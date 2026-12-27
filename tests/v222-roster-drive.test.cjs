'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const raw=fs.readFileSync('supabase/functions/cxr-roster-drive/index.ts','utf8').replace(/^import .*;\s*$/gm,'');
const code=stripTypeScriptTypes(raw,{mode:'transform'});
const {driveErrorText}=require('../cxr-roster.js');
const mail='fixture@fixture.iam.gserviceaccount.com';
assert.match(driveErrorText('DRIVE_ACCESS',424,mail,true),/fixture@fixture/);
assert.doesNotMatch(driveErrorText('DRIVE_ACCESS',424,mail,false),/fixture@fixture/);
assert.match(driveErrorText(undefined,424),/Viewer/);
async function fixture({admin=false,authorized=true,statuses=[403],source='schedule',quota=false,missingTotal=false}={}){
 let handler,attempts=0,logs=[],rpcCalls=0;
 const json=(data,status=200)=>Response.json(data,{status});
 const env={SUPABASE_URL:'https://example.test',SUPABASE_ANON_KEY:'fixture-anon',GOOGLE_SERVICE_ACCOUNT_JSON:JSON.stringify({client_email:mail,private_key:'AA==',token_uri:'https://oauth.example.test/token'})};
 const sandbox={Deno:{env:{get:k=>env[k]},serve:fn=>handler=fn},Response,Request,URLSearchParams,TextEncoder,AbortSignal,Uint8Array,btoa,atob,setTimeout:fn=>fn(),console:{info:(...v)=>logs.push(v.join(' ')),warn:(...v)=>logs.push(v.join(' '))},crypto:{subtle:{importKey:async()=>({}),sign:async()=>new Uint8Array([0]).buffer}},XLSX:{read:(_bytes,o)=>{assert.equal(o.sheetRows,40);assert.equal(o.dense,true);assert.equal(o.sheets.join(','),'Lịch Làm 2026,Lịch Làm 2027');return {Sheets:{'Lịch Làm 2026':{},'Lịch Làm 2027':{}}}},utils:{sheet_to_json:(_sheet,o)=>{assert.equal(o.range.e.r,39);assert.equal(o.range.e.c,719);return [[''],[''],['A'],['TỔNG'],['HỌ VÀ TÊN'],[''],['B'],[missingTotal?'':'TỔNG']]}}},parseRosterSheets:()=>({groups:[{},{}],warnings:[]}),fetch:async(url,opts)=>{
  if(url.includes('/rpc/')){rpcCalls++;return authorized?json(source==='leave'?'fixtureLeaveFile123456789':{groups:[],leaveAdmin:admin}):json({},403)}
  if(url.includes('oauth.example'))return json({access_token:'fixture-token'});
  assert.match(url,/googleapis\.com\/drive\/v3\/files\//);assert.equal(opts.headers.Authorization,'Bearer fixture-token');
  const status=statuses[Math.min(attempts++,statuses.length-1)];
  return status===200?new Response(new Uint8Array([1,2]),{status}):json({error:{errors:[{reason:quota?'rateLimitExceeded':'forbidden'}]}},status);
 }};
 vm.runInNewContext(code,sandbox);
 const res=await handler(new Request('https://example.test/function',{method:'POST',body:JSON.stringify({source}),headers:{Authorization:'Bearer fixture'}}));
 const body=source==='schedule'&&res.headers.get('content-type')?.includes('json')?await res.json():await res.text();
 return {status:res.status,body,attempts,logs,rpcCalls};
}
(async()=>{
 let r=await fixture({admin:true});assert.equal(r.status,424);assert.equal(r.body.code,'DRIVE_ACCESS');assert.equal(r.body.service_account,mail);assert.equal(r.attempts,1);assert.ok(r.logs.some(s=>s.includes(mail)));
 r=await fixture();assert.equal(r.body.service_account,undefined);assert.ok(!r.logs.join(' ').includes(mail));assert.equal(r.attempts,1);
 r=await fixture({statuses:[429,200]});assert.equal(r.status,200);assert.equal(r.attempts,2);assert.ok(r.body.checked_at);
 r=await fixture({statuses:[403,200],quota:true});assert.equal(r.status,200);assert.equal(r.attempts,2);
 r=await fixture({statuses:[200],missingTotal:true});assert.equal(r.status,502);assert.equal(r.body.code,'DRIVE_PROCESSING');
 r=await fixture({statuses:[404]});assert.equal(r.body.code,'DRIVE_ACCESS');assert.equal(r.attempts,1);
 r=await fixture({authorized:false});assert.equal(r.status,403);assert.equal(r.attempts,0);
 r=await fixture({source:'leave',statuses:[403]});assert.equal(r.status,424);assert.equal(r.body,'Drive unavailable');
 console.log('PASS V2.22 Drive authorization, ADMIN diagnosis only, temporary retry, legacy leave, status messages');
})().catch(e=>{console.error(e);process.exit(1)});
