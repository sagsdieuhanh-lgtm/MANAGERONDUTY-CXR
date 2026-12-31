'use strict';
/* V4.6 independent report access. Database membership remains authoritative.
 * null = existing role's legacy grants; [] = explicitly no reports. */
(function(root){
 const entries=[['report','BÁO CÁO BAN TGĐ'],['analysis','RADAR CAO ĐIỂM'],['viber-report','BÁO CÁO VIBER'],['quick-shift-report','BÁO CÁO NHANH CA TRỰC'],['shuttle','BÁO CÁO XE GIAO CA'],['ereport','E-REPORT / BBBT'],['data-storage','XUẤT – LƯU DỮ LIỆU']];
 const all=entries.map(x=>x[0]),base=['report','analysis','shuttle'];
 const knownRole=r=>['ADMIN','DH','KTS','PVHK','KHO','QA','IT','VIEWER'].includes(r);
 function effective(role,stored,active=true){
  if(!active||!knownRole(role))return [];
  if(role==='ADMIN')return all.slice();
  if(stored==null)return role==='DH'?all.slice():base.slice();
  if(!Array.isArray(stored))return [];
  return all.filter(k=>stored.includes(k));
 }
 function has(role,stored,key,active=true){return effective(role,stored,active).includes(key)}
 // null means unknown/unverified (including transport error), never legacy grants.
 const tierKeys=new Set([...all,'radio-custody','work-roster']);
 function validateCaps(value){
  if(!value||Object.getPrototypeOf(value)!==Object.prototype)return null;
  const entries=Object.entries(value);
  if(entries.some(([k,v])=>!tierKeys.has(k)||!['none','view','manage','admin'].includes(v)))return null;
  return Object.fromEntries(entries);
 }
 const label=k=>entries.find(x=>x[0]===k)?.[1]||k;
 root.SagsReportPermissionsV406={entries,all,effective,has,label,validateCaps};
 if(typeof module!=='undefined'&&module.exports)module.exports=root.SagsReportPermissionsV406;
})(typeof window==='undefined'?globalThis:window);
