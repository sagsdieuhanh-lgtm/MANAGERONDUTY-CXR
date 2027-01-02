'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('rns-admin.js','utf8');
assert.match(source,/mobileAdmin.matches\?'<div class="paMobileList"/);
assert.match(source,/manager_radio_permission_events/);
const extract=source.slice(source.indexOf(' async function bulkRadio('),source.indexOf(' async function loadShared('));
async function simulate({nonAdmin=false,cancel=false,stale=false,fail=false}={}){
 const accounts=[{id:'a',radar_unit:'DH',rns_role:'viewer',radar_active:true,radio_manage_eligible:true,radio_manage:false,display_name:'Test A'},{id:'b',radar_unit:'KHO',rns_role:'viewer',radar_active:true,radio_manage_eligible:true,radio_manage:false,display_name:'Test B'},{id:'protected',radar_unit:'ADMIN',radar_active:true,radio_manage_eligible:true,radio_manage:false},{id:'rnsAdmin',radar_unit:'DH',rns_role:'admin',radar_active:true,radio_manage_eligible:true,radio_manage:false},{id:'locked',radar_unit:'DH',radar_active:false,radio_manage_eligible:true,radio_manage:false}];
 const writes=[],messages=[],host={inert:false};
 const state=new Map(accounts.map(a=>[a.id,{user_id:a.id,unit:a.radar_unit,granted:a.radio_manage}]));
 if(stale)state.get('a').granted=true;
 const context={unit:nonAdmin?'DH':'ADMIN',bulkBusy:false,accountBusy:false,sharedBusy:false,loaded:true,accounts,bulkTargets:new Set(accounts.map(a=>a.id)),confirm:()=>!cancel,$:()=>host,mark:(id,m,e)=>messages.push({m,e}),filter:()=>{},loadShared:async()=>{for(const a of accounts)a.radio_manage=state.get(a.id).granted},sb:{rpc:async(name,args)=>{if(name==='manager_radio_permission_list')return {data:[...state.values()]};assert.equal(name,'manager_radio_permission_set');writes.push(args.p_user);if(fail&&args.p_user==='b')return {error:new Error('fixture failure')};state.get(args.p_user).granted=args.p_granted;return {data:true}}}};
 await vm.runInNewContext(extract+'\nbulkRadio(true)',context);
 assert.equal(host.inert,false);
 return {writes,messages};
}
(async()=>{
 assert.deepEqual((await simulate({nonAdmin:true})).writes,[]);
 assert.deepEqual((await simulate({cancel:true})).writes,[]);
 const ok=await simulate();assert.deepEqual(ok.writes,['a','b']);assert.match(ok.messages.at(-1).m,/2\/2/);
 const stale=await simulate({stale:true});assert.deepEqual(stale.writes,['b']);assert.match(stale.messages.at(-1).m,/1\/2/);
 const partial=await simulate({fail:true});assert.deepEqual(partial.writes,['a','b']);assert.match(partial.messages.at(-1).m,/1\/2/);assert.equal(partial.messages.at(-1).e,true);
 console.log('PASS permission center: admin guard, cancellation, protected targets, stale data, partial failure, verification and separate layouts');
})().catch(e=>{console.error(e);process.exitCode=1});

const tierExtract=source.slice(source.indexOf(' async function bulkTier('),source.indexOf(' async function loadShared('));
async function simulateTier({role='ADMIN',cancel=false,protectedTarget=false,missingGrant=false,stale=false,unverified=false,scopeDenied=false}={}){
 const accounts=[{id:'a',display_name:'Test A',radar_active:true,radar_unit:protectedTarget?'ADMIN':'DH',rns_role:'viewer'}];
 const writes=[],messages=[],host={inert:false};
 const state=new Map([['a:report','view']]);
 const ctx={unit:role,loaded:true,tierLoaded:true,bulkBusy:false,accountBusy:false,sharedBusy:false,accounts,bulkTargets:new Set(['a']),tierCaps:new Map(state),tierLabels:{manage:'QUẢN LÝ'},permissionApi:()=>({all:['report'],label:k=>k}),tierEligible:x=>x.radar_unit!=='ADMIN',tierEntries:()=>[['report','Report']],tierLabel:k=>k,tierBase:()=>!missingGrant,effectiveReports:()=>missingGrant?[]:['report'],capKey:(id,k)=>id+':'+k,confirm:()=>!cancel,$:()=>host,mark:(id,m,e)=>messages.push({m,e}),filter:()=>{},loadShared:async()=>{if(!unverified)ctx.tierCaps=new Map(state)},sb:{rpc:async(name,args)=>{assert.equal(name,'manager_report_tiers_set');writes.push(args.p_changes);if(stale)return {error:new Error('STALE_CAP')};if(scopeDenied)return {error:new Error('DATA_STORAGE_SCOPE_REQUIRED')};for(const c of args.p_changes)state.set(c.user_id+':'+c.module,c.level);return {data:args.p_changes.length}}}};
 await vm.runInNewContext(tierExtract+'\nbulkTier("report","manage")',ctx);
 assert.equal(host.inert,false);
 return {writes,messages};
}
(async()=>{
 for(const opts of [{role:'DH'},{cancel:true},{protectedTarget:true},{missingGrant:true}])assert.equal((await simulateTier(opts)).writes.length,0);
 const ok=await simulateTier();assert.equal(ok.writes[0][0].expected,'view');assert.match(ok.messages.at(-1).m,/Đã xác minh 1/);
 for(const opts of [{stale:true},{unverified:true}])assert.equal((await simulateTier(opts)).messages.at(-1).e,true);
 const scope=await simulateTier({scopeDenied:true});assert.equal(scope.messages.at(-1).e,true);assert.match(scope.messages.at(-1).m,/Kho sao lưu toàn bộ yêu cầu đủ quyền gốc/);assert.doesNotMatch(scope.messages.at(-1).m,/Đã xác minh/);
 console.log('PASS report cap UI: confirms batch, rejects mismatches and never claims unverified success');
})().catch(e=>{console.error(e);process.exitCode=1});

// Empty verified result differs from failed/malformed lookup or unknown cap.
{
 const {validateCaps}=require('../v406-report-permissions.js');
 assert.deepEqual(validateCaps({}),{});
 assert.deepEqual(validateCaps({ereport:'view',shuttle:'manage'}),{ereport:'view',shuttle:'manage'});
 for(const invalid of [null,undefined,[],false,{ereport:'owner'},{unknown:'admin'},JSON.parse('{"__proto__":"admin"}')])assert.equal(validateCaps(invalid),null);
}
