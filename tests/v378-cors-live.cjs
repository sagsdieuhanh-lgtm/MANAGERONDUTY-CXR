'use strict';
const assert=require('node:assert/strict');
const base='https://ivixjhwghprfxdtaupxc.supabase.co/functions/v1/';
const allowed=['https://sagsdieuhanh-lgtm.github.io','https://sagsdieuhanh-gif.github.io'];
(async()=>{
 for(const slug of ['sagscxr-rns-readsign','sagscxr-rns-attachments','sagscxr-rns-sync','sagscxr-radar-register']){
  for(const origin of allowed){
   const res=await fetch(base+slug,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,apikey,content-type,x-client-info'},signal:AbortSignal.timeout(12000)});
   assert.ok(res.ok,slug+' '+origin+' preflight HTTP '+res.status);
   assert.equal(res.headers.get('access-control-allow-origin'),origin,slug+' '+origin);
   console.log('PASS LIVE CORS',slug,origin);
  }
 }
 for(const origin of allowed){
  const res=await fetch(base+'cxr-roster-drive',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,apikey,content-type,x-client-info'},signal:AbortSignal.timeout(12000)});
  assert.ok(res.ok,'Roster preflight HTTP '+res.status);
  assert.ok([origin,'*'].includes(res.headers.get('access-control-allow-origin')),'Roster CORS');
  console.log('PASS LIVE CORS cxr-roster-drive',origin);
 }
})().catch(e=>{console.error(e.message);process.exitCode=1});
