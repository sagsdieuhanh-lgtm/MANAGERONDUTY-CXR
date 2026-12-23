'use strict';
// Exercise the actual fetch handler with controlled network + cache (no live APIs).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const base='https://example.test/MANAGERONDUTY-CXR/',offline=base+'ereport-offline/index.html';
let handler,shouldFail=false,online=true,hasCache=false,calls=0;
const sandbox={URL,Response,AbortSignal,self:{location:{href:base+'manager-offline-sw.js'},navigator:{get onLine(){return online}},addEventListener(name,fn){if(name==='fetch')handler=fn}},caches:{async open(){return{async match(url){return hasCache&&url===offline?new Response('<base href="../"><h1>offline</h1>'):null}}}},async fetch(){calls++;if(shouldFail)throw Error('network');return new Response('network ok')}};
vm.runInNewContext(fs.readFileSync('manager-offline-sw.js','utf8'),sandbox);
async function navigate(url){let promise;handler({request:{url,method:'GET',mode:'navigate'},respondWith(v){promise=v}});return promise}
(async()=>{
 let res=await navigate(offline);assert.equal(await res.text(),'network ok');assert.equal(calls,1,'first online open must load the offline app even without a prepared cache');
 hasCache=true;shouldFail=true;res=await navigate(offline);assert.match(await res.text(),/offline/);
 online=false;res=await navigate(base);assert.match(await res.text(),/offline/);assert.equal(calls,2);
 hasCache=false;res=await navigate(base);assert.equal(res.status,503);
 online=true;shouldFail=false;res=await navigate(base);assert.equal(await res.text(),'network ok');
 console.log('PASS online/offline recovery and unavailable-cache fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
// Every singleton mutation must satisfy safe-update; closed records must be restricted by visible roster.
const migration=fs.readFileSync('supabase/migrations/20261223030950_cxr_roster_singleton_write_and_closed_visibility_v216.sql','utf8');
const updates=[...migration.matchAll(/update cxr_roster\\.store set [^;]+;/gi)].map(m=>m[0]);
assert.equal(updates.length,5);assert.ok(updates.every(m=>/where id is true;$/i.test(m)));
assert.match(migration,/from jsonb_each\\(p\\) a\\(k,v\\)[\\s\\S]*?where exists\\(select from jsonb_array_elements\\(s\\.roster\\)[\\s\\S]*?into s\\.closed_months from jsonb_each\\(s\\.closed_months\\)/);
assert.ok(migration.includes("'closed',s.closed_months"));
console.log('PASS roster safe-update and closed visibility contract');
