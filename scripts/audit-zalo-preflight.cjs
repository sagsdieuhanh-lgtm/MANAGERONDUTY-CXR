'use strict';
// Read-only CORS probe, intentionally separate from ordinary Pages CI.
// It never sends a POST, accesses a token, changes a configuration or contacts a Zalo group.
const assert=require('node:assert/strict');
const endpoint='https://ivixjhwghprfxdtaupxc.supabase.co/functions/v1/sags-shuttle-zalo';
const origins=['https://sagsdieuhanh-lgtm.github.io','https://sagsdieuhanh-gif.github.io'];
(async()=>{
 let passed=0;
 for(const origin of origins){
  const r=await fetch(endpoint,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,apikey,content-type,x-client-info'},signal:AbortSignal.timeout(12000),redirect:'error'});
  const allow=r.headers.get('access-control-allow-origin');const ok=r.ok&&allow===origin;
  console.log(ok?'PASS':'BLOCKED',origin,r.status,allow);if(ok)passed++;
 }
 assert.equal(passed,origins.length,'Zalo Edge deployment does not support both approved origins');
})().catch(e=>{console.error(e.message);process.exitCode=1});
