const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync('v371-ereport-forms.js','utf8'),sandbox);
const forms=sandbox.window.SagsEreportFormsV371;assert.equal(forms.length,7);assert.deepEqual(Array.from(forms,f=>f.id).sort(),['bbbt','fsags421','fsags423','fsags54','fsags551','fsags94','tvj_gof_035']);
const expected={fsags421:163,fsags423:206,fsags551:162,fsags54:44,bbbt:60,fsags94:28,tvj_gof_035:132};
for(const f of forms){assert.equal(f.fields.length,expected[f.id]);assert.equal(new Set(f.fields.map(x=>x.key)).size,f.fields.length);for(const p of f.pages){const b=fs.readFileSync(p.image);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a')}}
const ws=fs.readFileSync('v300-workspace.js','utf8'),html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('v371-ereport.js','utf8');assert.ok(ws.includes("'ereport','data-storage','quick-shift-report','viber-report'].includes(k))return hasReport(k)"));assert.match(html,/v371-ereport-forms\.js/);assert.match(js,/ops_manager_archive_now/);assert.match(js,/validArchive/);assert.match(js,/status:options\.complete\|\|completedAt\?'COMPLETED':'DRAFT'/);assert.match(js,/showDirectoryPicker/);console.log('PASS 7 original form registries and images; Manager preview wiring');

const saveBody=js.slice(js.indexOf(' async function save(options={}){'),js.indexOf(' function signatureValue'));
const loadBody=js.slice(js.indexOf(' async function loadDocs(){'),js.indexOf(' function seed(){'));
assert.match(saveBody,/appendRevision/);assert.match(loadBody,/localRecord/);
assert.doesNotMatch(saveBody,/\.db\.|ops_ereport_revisions/);assert.doesNotMatch(loadBody,/\.db\.|ops_ereport_revisions/);
assert.match(js,/ops_flights/);assert.match(js,/localKey\('flights',c\.userId,d\)/);
assert.match(js,/if\(standalone\)return loadCachedFlights/);
assert.match(js,/ops_daily_archive/);assert.match(js,/ops_archive_settings/);
assert.match(fs.readFileSync('ereport-offline/sw.js','utf8'),/sags-manager-ereport-offline-v59912/);
console.log('PASS E-REPORT local revisions / flight cache and independent Manager archive');

assert.ok(ws.includes("./rns/native.js?v=2.20"));assert.match(ws,/from\('sags_docs_members'\)\.select\('role,active'\)/);assert.match(ws,/data\?\.active!==true/);assert.match(html,/SagsManagerRnsSession/);assert.ok(!fs.existsSync('rns/readsign.js'));console.log('PASS integrated READ & SIGN and independent RNS membership');

const native=fs.readFileSync('rns/native.js','utf8');assert.ok(native.includes('tra cứu văn bản')&&!native.includes('readsign.js'));assert.ok(!native.includes('QUẢN LÝ TÀI KHOẢN')&&!native.includes('iframe'));assert.ok(!fs.existsSync('rns/manager.js'));assert.ok(/rns\/native\.css\?v=\d+\.\d+/.test(html));console.log('PASS native RNS workflow-only UI');

assert.equal(sandbox.window.SagsEreportRetiredFormsV388[0].id,'fsags208');assert.equal(forms.find(f=>f.id==='tvj_gof_035').code,'TVJ-GOF-035');assert.ok(!forms.some(f=>f.id==='fsags208'));

const groupMap=JSON.parse(js.match(/const QUICK_GROUPS=(\{.*\});/)[1]);for(const f of forms){const keys=groupMap[f.id].flatMap(g=>g.keys);assert.equal(keys.length,f.fields.length);assert.equal(new Set(keys).size,keys.length);assert.deepEqual([...keys].sort(),Array.from(f.fields,x=>x.key).sort())}assert.ok(groupMap.fsags421.some(g=>g.title==='MỐC GIỜ · ĐẾN'));console.log('PASS grouped field coverage');

assert.match(js,/const TIMELINE_ROWS=/);assert.match(js,/quick\.showModal\(\)/);assert.match(js,/er392-time/);

assert.match(js,/localHistory\(userId\)/);assert.match(js,/k\[1\]===userId/);assert.match(js,/save\(\{exported:true,formCheck:\{schema:'smart-form-check-v1'/);assert.match(saveBody,/form_check:options\.formCheck/);const exportStart=js.indexOf(' async function exportPDF('),exportEnd=js.indexOf(' // Arithmetic parser:',exportStart),exportBody=js.slice(exportStart,exportEnd);assert.ok(exportBody.indexOf('if(check.draft||!check.checked)return;')>0&&exportBody.indexOf('if(check.draft||!check.checked)return;')<exportBody.indexOf('await queueFdsPDF('));assert.match(exportBody,/smartFdsFlight\(exportFlight,check\.scope\)/);assert.match(js,/CHUYẾN ĐÃ LÀM HÔM NAY/);assert.match(js,/function markEdited\(\)/);

assert.match(js,/function tickLocalBackup\(/);assert.match(js,/owner_uid:uid/);assert.match(js,/function restoreLocalBackup/);assert.doesNotMatch(saveBody,/exportLocalBackup/);
const slotSource=js.slice(js.indexOf(' function dueSlot('),js.indexOf(' const validBackupTime='));const slot=vm.runInNewContext(slotSource+';dueSlot');assert.equal(slot('08:00',new Date('2026-12-11T00:59:00Z')),'2026-12-10T08:00');assert.equal(slot('08:00',new Date('2026-12-11T01:00:00Z')),'2026-12-11T08:00');console.log('PASS scheduled backup Vietnam time and no per-save export');

assert.match(js,/ops_manager_full_backup/);assert.match(js,/FULL_BACKUP_SCHEMA/);assert.match(js,/function validateCloudBackup/);assert.match(js,/function renderFullTrace/);const fullSQL=fs.readFileSync('server/v395-manager-full-backup.sql','utf8');assert.match(fullSQL,/NOT_AUTHORIZED/);assert.match(fullSQL,/from public,anon/);assert.doesNotMatch(fullSQL,/auth\.users|service_role/);console.log('PASS full backup scope, auth guard and read-only trace');

assert.match(js,/er395-closeout-row/);assert.match(js,/The 1st.*The 2nd.*The 3rd/);assert.doesNotMatch(js,/Boarding: the/);assert.match(js,/def.type==='checkbox'.*aria-pressed/);assert.match(js,/const top=el\('div',null,'er392-head'\)/);
assert.match(js,/function rasterVisiblePage/);assert.match(js,/range.getBoundingClientRect\(\)/);assert.match(js,/getComputedStyle\(cell\)/);assert.doesNotMatch(js,/In \/ PDF bản nháp|function printPaper/);assert.match(js,/er548-sheet/);assert.match(js,/er548-complete/);assert.match(js,/morePanel\.showModal\(\)/);assert.doesNotMatch(js,/c\.fillText\('BẢN NHÁP'/);

assert.match(js,/function installSharedPage/);assert.match(js,/sheet\.erSharedPage\.flush\(\)/);assert.match(js,/surface\.getContext\('2d'\)\.drawImage/);assert.match(js,/function stopSharedPages/);
assert.match(js,/function renderBbbtQuick/);assert.match(js,/function openMiniCalculator/);assert.match(js,/er397-paper-check/);const calcSource=js.slice(js.indexOf(' function calcValue('),js.indexOf(' let calcExpr='));const calc=vm.runInNewContext(calcSource+';calcValue');assert.equal(calc('2+3×4'),14);assert.equal(calc('100×15%'),15);assert.throws(()=>calc('1÷0'));assert.throws(()=>calc('alert(1)'));console.log('PASS BBBT and safe offline calculator');

assert.equal(forms.find(f=>f.id==='bbbt').pages.length,2);assert.equal(forms.find(f=>f.id==='bbbt').fields.filter(d=>d.type==='photo').length,12);assert.match(js,/function visiblePages/);assert.match(js,/function photoValue/);
assert.ok(html.includes('button[aria-pressed=true]:not(.er371-cell):not(.er397-chip)'));assert.ok(!html.includes('#v300Root .er371 button[aria-pressed=true],'));console.log('PASS paper checkboxes excluded from Manager global selected-button styles');

assert.match(js,/function toggleBbbt/);assert.match(js,/function allocateBbbtSerial/);assert.match(js,/function createManualFlight/);assert.match(js,/bbbtFlight:\[\.\.\.new Set/);assert.equal(forms.find(f=>f.id==='bbbt').fields.filter(d=>d.key==='bbbtSerial').length,1);

for(const slug of ['sagscxr-rns-manage','sagscxr-rns-password','sagscxr-rns-attachments','sagscxr-rns-readsign','sagscxr-rns-sync','sagscxr-radar-register','sags-shuttle-zalo'])assert.ok(fs.existsSync('supabase/functions/'+slug+'/index.ts'));for(const slug of ['sagscxr-radar-register','sagscxr-rns-attachments','sagscxr-rns-readsign','sagscxr-rns-sync'])assert.equal(fs.readFileSync('server/'+slug+'.ts','utf8'),fs.readFileSync('supabase/functions/'+slug+'/index.ts','utf8'));console.log('PASS unified backend inventory and compatible mirrors');

assert.equal((js.match(/button\('⚡ NHẬP NHANH'/g)||[]).length,1);assert.doesNotMatch(js,/button\('(?:NHẬP SỐ LIỆU|⚡ NHẬP NHANH MẪU ĐÃ CHỌN|⚡ NHẬP NHANH NGHIỆP VỤ)'/);assert.match(js,/columnHead\.hidden=!isTimeline/);console.log('PASS one quick entry, collapsible sections and full field coverage');

assert.match(html,/manager-mobile\.css\?v=4\.1/);assert.match(fs.readFileSync('ereport-offline/index.html','utf8'),/manager-mobile\.css\?v=4\.1/);assert.match(fs.readFileSync('ereport-offline/sw.js','utf8'),/manager-mobile\.css\?v=4\.1/);assert.match(js,/er401-nav/);assert.match(js,/er401-date-tools/);console.log('PASS shared mobile layout included in offline precache');

(async()=>{const extract=js.slice(js.indexOf(' function archiveReadDb('),js.indexOf(' function archiveTable('));const sandbox={validDay:d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)};const api=vm.runInNewContext(extract+';({archiveReadDb,archiveDates})',sandbox);const tables={ops_flights:[{service_date:'2026-12-11',arrival:'VJ999'},{service_date:'2026-12-12',arrival:'VJ888'}]};const db=api.archiveReadDb(tables);assert.equal((await db.from('ops_flights').select('*').eq('service_date','2026-12-11').maybeSingle()).data.arrival,'VJ999');assert.equal(typeof db.from('ops_flights').insert,'undefined');assert.throws(()=>db.from('missing'));assert.equal(JSON.stringify(api.archiveDates(tables,[[['working','uid','2026-12-10'],{}]])),'["2026-12-12","2026-12-11","2026-12-10"]');assert.equal(tables.ops_flights.length,2);console.log('PASS day-first backup reader and isolated read-only data adapter')})().catch(e=>{console.error(e);process.exitCode=1});

assert.match(js,/function writeBackupFolder/);assert.match(js,/function flushPending/);assert.match(js,/CẤP LẠI QUYỀN GHI/);assert.match(js,/backup-pending-full/);

const routeSource=js.slice(js.indexOf(' function routeFields('),js.indexOf(' function fillDraftRoutes('));
const routeApi=vm.runInNewContext(routeSource+';({routeFields,fillMissingRoutes})');
const eqRoute=(f,k,v)=>assert.deepEqual(JSON.parse(JSON.stringify(routeApi.routeFields(f,k))),v);
const pair={arrival_route:'HAN-CXR',departure_route:'CXR-SGN'};
eqRoute(pair,'fsags421',{f421_route1:'HAN',f421_route2:'CXR',f421_route3:'SGN'});
eqRoute(pair,'fsags423',{route1:'HAN',route2:'CXR',route3:'SGN'});
eqRoute(pair,'fsags551',{f551_route1:'HAN',f551_route3:'SGN'});
eqRoute(pair,'fsags54',{FSAGS54_sector:'CXR-SGN'});
eqRoute(pair,'fsags94',{clc94_sector:'CXR-SGN'});
eqRoute(pair,'bbbt',{bbbtRoute:'HAN-CXR / CXR-SGN'});
eqRoute(pair,'tvj_gof_035',{routing:'HAN-CXR / CXR-SGN'});
eqRoute({arrival_route:'icn – cxr'},'fsags423',{route1:'ICN',route2:'CXR'});
eqRoute({departure_route:'CXR → KUL'},'fsags423',{route2:'CXR',route3:'KUL'});
eqRoute({arrival_route:'TBA',departure_route:'SGN-HAN'},'fsags423',{});
eqRoute({},'fsags421',{});
assert.deepEqual(JSON.parse(JSON.stringify(routeApi.fillMissingRoutes({route1:'DAD',route3:'',h5Start:'12:00'},pair,'fsags423'))),{route1:'DAD',route2:'CXR',route3:'',h5Start:'12:00'});
console.log('PASS V4.8 route auto-fill for all seven forms, one-way/missing legs, preserved existing fields');

assert.match(js,/function writeDraft\(/);assert.match(js,/durability:'strict'/);assert.match(js,/t\.oncomplete=resolve/);assert.match(js,/st\.put\(item\.session,sessionKey\(item\.uid\)\)/);assert.match(js,/\.slice\(0,3\);st\.put\(points,rk\)/);assert.match(js,/dialog\.addEventListener\('input',capture\)/);assert.match(js,/root\.addEventListener\('pagehide',lifecycleSave\)/);assert.match(js,/function resumeSession\(/);
console.log('PASS V5.0 local transactional autosave, session recovery and bounded recovery ring');

{
 const fs=require('node:fs'),src=fs.readFileSync('v371-ereport.js','utf8'),assert=require('node:assert/strict');
 const code=src.slice(src.indexOf(' function upperField('),src.indexOf(' function bindUppercase('));
 const fn=new Function(code+';return upperField;')();
 assert.equal(fn({type:'textarea'},'điều hành – chuyến bay'),'ĐIỀU HÀNH – CHUYẾN BAY');
 assert.equal(fn({type:'text'},'a321 / vn-a123'),'A321 / VN-A123');
 assert.equal(fn({type:'time'},'09:35'),'09:35');
 assert.equal(fn({type:'number'},'125/1320'),'125/1320');
 assert.equal(fn({type:'checkbox'},true),true);
 assert.equal(fn({type:'photo'},'data:image/jpeg;base64,aBc'),'data:image/jpeg;base64,aBc');
 assert.equal(fn({type:'signature'},'data:image/png;base64,aBc'),'data:image/png;base64,aBc');
 console.log('PASS V5.3 uppercase Vietnamese field data, preserve numerical values and binary payloads');
}

{const lanSrc=js.slice(js.indexOf(' function lanSame('),js.indexOf(' function lanEditing('));const merge=vm.runInNewContext(lanSrc+';lanMerge');const normalize=x=>JSON.parse(JSON.stringify(x));const a={document_id:'a',revision:1,payload:{fields:{x:1}}},b={document_id:'b',revision:1,payload:{fields:{x:2}}},a2={...a,revision:2};assert.deepEqual(normalize(merge('docs',[a],[a,b])),{value:[a,b],conflict:false});assert.deepEqual(normalize(merge('docs',[a],[{...a,payload:{fields:{x:9}}},a2,b])),{value:[a,b],conflict:true});assert.deepEqual(normalize(merge('docs',[a],null)),{value:[a],conflict:false});assert.equal(merge('working',{fields:{x:1},at:'a'},{fields:{x:2},at:'b'}).conflict,true);assert.equal(merge('working',{fields:{x:1},at:'a'},{fields:{x:1},at:'b'}).conflict,false);assert.equal(merge('flights',{flights:[{id:'1',reg:'A'}]},{flights:[{id:'1',reg:'B'},{id:'2'}]}).conflict,true);console.log('PASS LAN merge new records, fork preservation, no overwrite/delete, draft and flight conflict')}

{const start=js.indexOf(' const BULK_CHECK_KEYS='),end=js.indexOf(' function personalNameField(',start);const api=vm.runInNewContext(js.slice(start,end)+';({bulkPlan,checkText})');const defs=[{key:'FSAGS54_check_01',label:'Check',type:'checkbox'},{key:'f551_cargoYes',label:'Cargo Yes',type:'checkbox'},{key:'f551_cargoNo',label:'Cargo No',type:'checkbox'},{key:'h5Start',label:'Start',type:'time'},{key:'coordArrName',label:'Full name',type:'text'},{key:'sigArr',label:'Signature',type:'signature'},{key:'arrPax',label:'Pax',type:'number'}];const plan=(a,v)=>JSON.parse(JSON.stringify(api.bulkPlan(defs,v,a)));assert.deepEqual(plan('na',{}),[['FSAGS54_check_01',true],['h5Start','N/A'],['arrPax','N/A']]);assert.deepEqual(plan('nil',{FSAGS54_check_01:false,h5Start:'09:35',arrPax:0}),[]);assert.deepEqual(plan('nil',{f551_cargoYes:true}),[['FSAGS54_check_01',true],['h5Start','NIL'],['arrPax','NIL']]);assert.deepEqual(JSON.parse(JSON.stringify(api.bulkPlan([{key:'b1TotalBags',type:'text',label:'Total Bags'}],{},'nil',{b1TotalBags:{pcs:'7',kg:''}}))),[]);assert.equal(api.checkText('NIL'),'NIL');assert.equal(api.checkText('N/A'),'N/A');assert.equal(api.checkText('/'),'/');console.log('PASS scoped bulk marks preserve false/zero/entered values, avoid conflicting checks, protect identity and signatures')}

{const start=js.indexOf(' function legacySignaturePlan('),end=js.indexOf(' async function legacyTemplateMenu(',start);const plan=vm.runInNewContext(js.slice(start,end)+';legacySignaturePlan');const p={fullName:'Test Name',signature:'test-sign'};const norm=x=>JSON.parse(JSON.stringify(x));assert.deepEqual(norm(plan('fsags423',{turnaround:true},p,'BOTH')),{sigArr:'test-sign',coordArrName:'TEST NAME',sigDep:'test-sign',coordDepName:'TEST NAME'});assert.deepEqual(norm(plan('fsags421',{f421_departure:true},p,'DEP')),{f421_sigDep:'test-sign',f421_coordDepName:'TEST NAME'});assert.throws(()=>plan('fsags423',{turnaround:true},p));assert.deepEqual(norm(plan('fsags423',{departure:true},p,'ARR')),{sigArr:'test-sign',coordArrName:'TEST NAME'});assert.deepEqual(norm(plan('fsags421',{},p,'ARR')),{f421_sigArr:'test-sign',f421_coordArrName:'TEST NAME'});assert.deepEqual(norm(plan('fsags423',{sigArr:'old-arr',coordArrName:'OLD'},p,'DEP')),{sigDep:'test-sign',coordDepName:'TEST NAME'});assert.deepEqual(norm(plan('fsags421',{},p,'BOTH')),{f421_sigArr:'test-sign',f421_coordArrName:'TEST NAME',f421_sigDep:'test-sign',f421_coordDepName:'TEST NAME'});assert.deepEqual(norm(plan('fsags551',{},p)),{f551_loadingStaffSig:'test-sign',f551_loadingStaffName:'TEST NAME'});assert.deepEqual(norm(plan('bbbt',{},p)),{bbbtSigAgent1:'test-sign',bbbtPerson1:'TEST NAME'});console.log('PASS V1.67 signature mapping, no unrelated role signatures')}

{const a=js.indexOf(' function formDateField('),b=js.indexOf(' function applyFormPatch(',a);const upper=js.slice(js.indexOf(' function upperField('),js.indexOf(' function bindUppercase('));const fn=vm.runInNewContext(upper+js.slice(a,b)+';unifiedPatch');const defs=['ADL','CHD','INF','TOTAL'].map(k=>({key:'b1'+k,label:k,type:k==='TOTAL'?'computed':'number'}));const norm=x=>JSON.parse(JSON.stringify(x));assert.deepEqual(norm(fn(defs,{b1ADL:'120',b1CHD:'5',b1INF:'2'},{b1CHD:'0'}).next),{b1ADL:'120',b1CHD:'0',b1INF:'2',b1TOTAL:'122'});assert.equal(fn(defs,{b1ADL:'120',b1CHD:'5',b1INF:'2',b1TOTAL:'127'},{b1INF:'N/A'}).next.b1TOTAL,'');assert.throws(()=>fn(defs,{}, {b1ADL:'-1'}));console.log('PASS unified form engine: same patch and derived TOTAL across input modes; no invented zero for unknown values')}

{const start=js.indexOf(' function smartFormScope('),end=js.indexOf(' async function checkedExport(',start);const {smartFormCheck,smartFormScope,smartFdsFlight}=vm.runInNewContext(js.slice(start,end)+';({smartFormCheck,smartFormScope,smartFdsFlight})');const form=key=>forms.find(x=>x.id===key),flight={arrival:'VJ782',departure:'VJ781',aircraft_reg:'VNA631'};const v={date:'2026-12-13',acType:'A321',regn:'VNA631',fltBefore:'VJ782',route1:'HAN',bayBefore:'31',sta:'20:00',arrPaxTTL:'180',arrPaxC:'0',arrPaxY:'180',arrPaxI:'0',turnaround:true,h5Start:'20:00',h6Start:'20:01',h7Start:'20:02',h8Start:'20:03',h8Finish:'20:10',priorityBag:'0/0',yBag:'0/0',arrCargo:'NIL',arrMail:'NIL',arrDelayNo:true,coordArrName:'TEST',sigArr:'sign'};
 const run=(id,v,scope)=>smartFormCheck(form(id),v,flight,scope);
 const a=run('fsags423',v,'ARR');assert.ok(a.some(x=>x.code==='CR-ARR-BAG-0'&&x.level==='warning'));assert.ok(a.every(x=>!x.code.startsWith('CR-DEP')));assert.equal(smartFormScope('fsags423',v,flight),'ARR');
 const b=run('fsags423',{...v,yBag:'100/1300',offloadBagStart:'23:55',offloadBagFinish:'00:05'},'ARR');assert.ok(!b.some(x=>x.code==='CR-ARR-BAG-TT'));assert.ok(!b.some(x=>x.code==='CR-ARR-BAG-0'));
 assert.ok(run('fsags423',{...v,yBag:''},'ARR').some(x=>x.code==='CR-ARR-BAG-M'&&x.level==='error'));
 const d=run('fsags423',{depPaxTTL:'180',boardTime1:'20:00',b1ADL:'180',b1CHD:'0',b1INF:'0',b1TOTAL:'180',b1TotalBags:'100/1300'},'DEP');assert.ok(d.some(x=>x.code==='CR-DEP-LIR'));assert.ok(d.some(x=>x.code==='CR-DEP-MATCH'));assert.ok(d.every(x=>!x.code.startsWith('CR-ARR')));
 const vj=run('tvj_gof_035',{totalPaxLdm:180,arrBaggagePcs:0,arrBaggageKgs:100},'ARR');assert.ok(vj.some(x=>x.code==='VJ-ARR-BAGE'&&x.level==='error'));
 assert.equal(smartFdsFlight(flight,'ARR').departure,'');assert.equal(smartFdsFlight(flight,'DEP').arrival,'');assert.equal(smartFdsFlight(flight,'BOTH').departure,'VJ781');
 for(const form of forms){const issues=smartFormCheck(form,{},flight,'BOTH');assert.ok(issues.length);for(const issue of issues)assert.ok(issue.keys.every(k=>form.fields.some(d=>d.key===k)),issue.code)}
 console.log('PASS Smart Form Check: 7 forms, ARR/DEP isolation, baggage dependencies, LIR, midnight, FDS scope');
}

{const start=js.indexOf(' function activityDay('),end=js.indexOf(' async function openWorkedForm(',start);const {activityDay,groupWorkedFlights}=vm.runInNewContext(js.slice(start,end)+';({activityDay,groupWorkedFlights})');
 assert.equal(activityDay('2026-12-13T17:01:00Z'),'2026-12-14');assert.equal(activityDay('2026-12-13T16:59:00Z'),'2026-12-13');assert.equal(activityDay(''),'');
 const x=groupWorkedFlights([{day:'2026-12-13',id:'A',formCode:'fsags421',at:'2026-12-13T17:01:00Z'},{day:'2026-12-13',id:'A',formCode:'fsags423',at:'2026-12-13T17:03:00Z'},{day:'2026-12-14',id:'A',formCode:'fsags421',at:'2026-12-14T01:00:00Z'}]);
 assert.equal(x.length,2);assert.equal(x[0].day,'2026-12-14');assert.equal(x[1].forms.length,2);
 assert.match(js,/if\(pdfRequested&&check\.returnToFlights\)await returnAfterPDF/);assert.match(js,/await localRecord\(sessionKey\(uid\),null\)/);assert.match(js,/returnToFlights:true/);
 console.log('PASS V5.45 history grouped by flight/service date and Vietnam activity day; return after PDF');
}

{const a=js.indexOf(' function rosterPlanSource('),b=js.indexOf(' async function rosterLibrary(',a);const {parseDailyRoster,rosterLabel}=vm.runInNewContext(js.slice(a,b)+';({parseDailyRoster,rosterLabel})');
 const headers=['FlightNo','ArrFlightDate','DepFlightDate','Route','STA','STD','ACRegNo','ACType','ParkingBay','Grnd_Cor','Grnd_Ld','Grnd_Ls'];
 const rows=[['Date: ','13-Dec-2026'],headers,['VJ1616 782','Dec 13, 26','Dec 13, 26','SGN-CXR-HAN','0415','0845','VNA670','A321','52','HOANGNMP / QUOCT, ANHNN','','TUANHH'],['N43529 3658','Dec 13, 26','Dec 13, 26','KZN-CXR-OVB','1945','2150','','','54','VIPN','',''],['TW037 038','Dec 13, 26','Dec 14, 26','TAE-CXR-TAE','2335','0035+','HL8379','B737','32','CANHNV','','HIEUPT'],['VJ5201','Dec 14, 26','','OVB-CXR','0305+','','','','','HUYENNT','','']];
 const r=parseDailyRoster(rows,'2026-12-13');assert.equal(r.issues.length,0);assert.equal(r.assignments.length,4);assert.equal(r.assignments[0].departure,'VJ782');assert.equal(r.assignments[1].departure,'N43658');assert.equal(r.assignments[2].std_min,1475);assert.equal(r.assignments[3].sta_min,1625);assert.match(rosterLabel(r.assignments[0]),/HOANGNMP \/ QUOCT, ANHNN/);assert.throws(()=>parseDailyRoster(rows,'2026-12-14'));
 console.log('PASS DAILY_ROSTER exact pair, original names, next day, numeric carrier prefix and date guard');
}

{const a=js.indexOf(' function rosterPlanSource('),b=js.indexOf(' async function rosterLibrary(',a);const {parseDailyRoster,rosterPrefill,rosterBlankPatch}=vm.runInNewContext(js.slice(a,b)+';({parseDailyRoster,rosterPrefill,rosterBlankPatch})');
 const h=['FlightNo','ArrFlightDate','DepFlightDate','Route','STA','STD','ACRegNo','ACType','ParkingBay','Grnd_Cor','Grnd_Ld','Grnd_Ls','ETA','ETD','ChockOn','ChockOff','ACDoorClose','PushBackTime','TotalPax','Booking','Baggage','Cargo','BookingCargo','LIRCargo','Gate','FlightType'];
 const rows=[['Date:','13-Dec-2026'],h,['VJ1616 782','Dec 13, 26','Dec 13, 26','SGN-CXR-HAN','0415','0845','VNA670','A321','52','TEST','','','0400','0840','0404','0844','0843','0845','0/216','0/0/220','0/0;156/2055','0/0;9/95','20','50','2','PAX'],['TW037 038','Dec 13, 26','Dec 14, 26','TAE-CXR-TAE','2335','0035+','HL8379','B737','32','','','','0030+','0040+','','','','','185/0','0/0/185','154/1771;0/0','0/0;0/0','','','','PAX']];
 const [f,g]=parseDailyRoster(rows,'2026-12-13').assignments;assert.equal(f.roster_plan.eta,'04:00');assert.equal(f.roster_plan.etd,'08:40');assert.equal(f.roster_plan.flight_type,'PAX');
 assert.equal(f.chocked,true);assert.ok(!g.chocked);
 for(const col of [14,15]){const row=rows[3].slice();row[col]='00:00';assert.equal(parseDailyRoster([rows[0],h,row],'2026-12-13').assignments[0].chocked,true)}
 assert.equal(Object.keys(f.roster_plan).sort().join(','),'arrival_date,booking,departure_date,eta,etd,flight_type');
 const p=rosterPrefill(f,'fsags423');assert.equal(p.sta,'04:15');assert.equal(p.std,'08:45');assert.equal(p.eta,'04:00');assert.equal(p.etd,'08:40');assert.equal(p.bookingF,'0');assert.equal(p.bookingC,'0');assert.equal(p.bookingY,'220');assert.equal(p.bayBefore,'52');assert.equal(p.bayAfter,'52');
 const z=rosterPrefill(g,'fsags421');assert.equal(z.f421_std,'00:35+');assert.equal(z.f421_eta,'00:30+');assert.equal(z.f421_etd,'00:40+');assert.equal(rosterPrefill(g,'fsags54').FSAGS54_flightDate,'TW038 / 2026-12-14');
 const w=rosterPrefill(g,'fsags551');assert.equal(w.f551_std,'00:35');assert.equal(w.f551_etd,'00:40');assert.equal(w.f551_bay,'32');
 const v=rosterPrefill(f,'tvj_gof_035');assert.equal(v.etd,'08:40');assert.equal(v.parkingPosition,'52');
 for(const form of forms)for(const key of Object.keys(rosterPrefill(f,form.id))){assert.ok(form.fields.some(d=>d.key===key),form.id+' '+key);assert.ok(!/pax|bag|cargo|h\d+Start|ata|atd|door|pushback|sig|chock/i.test(key),key)}
 const patch=rosterBlankPatch({eta:'04:12',bookingY:'225',etd:''},f,'fsags423',[{key:'eta'},{key:'bookingY'},{key:'etd'}]);assert.equal(patch.eta,undefined);assert.equal(patch.bookingY,undefined);assert.equal(patch.etd,'08:40');
 console.log('PASS ROSTER planning whitelist: ETA/ETD, no actual times/PAX/bag/cargo, retains edits');
}

assert.match(js,/function captureEditorView\(host\)/);assert.match(js,/top:editor\.scrollTop/);assert.match(js,/editor\.scrollTop=v\.top/);assert.match(js,/renderForms\(panel,viewState\);restoreEditorView\(host,viewState\)/);assert.match(js,/if\(pdfRequested&&check\.returnToFlights\)await returnAfterPDF/);

{const a=js.indexOf(' function allowedFlightSource('),b=js.indexOf(' function usableRoster(',a);const allow=vm.runInNewContext(js.slice(a,b)+';allowedFlightSource');assert.equal(allow({id:'old'},'roster'),false);assert.equal(allow({id:'old'},'manual'),false);assert.equal(allow({id:'old'},'roster','old'),true);assert.equal(allow({id:'R',roster_only:true},'roster'),true);assert.equal(allow({id:'M',manual:true},'manual'),true);const load=js.slice(js.indexOf(' async function refreshRosterCache('),js.indexOf(' // Once per idle landing/login'));assert.match(load,/from\('ops_ereport_roster'\)/);assert.doesNotMatch(load,/from\('ops_flights'\)/);console.log('PASS EREPORT ROSTER/manual only; legacy selected record remains accessible')}

assert.match(js,/button\('TẠO BIỂU MẪU THỦ CÔNG',createManualFlight,storageTools\)/);
assert.doesNotMatch(js,/button\('＋ TẠO CHUYẾN THỦ CÔNG'/);

assert.match(js,/storageTools\.append\(el\('summary','⋯ THÊM'\)/);assert.match(js,/button\('TẠO BIỂU MẪU THỦ CÔNG',createManualFlight,storageTools\)/);assert.doesNotMatch(js,/\['manual','MANUAL'\]/);

assert.match(js,/VẪN XUẤT PDF/);assert.match(js,/EXPORTED_WITH_WARNINGS/);assert.doesNotMatch(js,/if\(warnings.length&&!reason.value.trim\(\)\)/);

assert.match(js,/function decodeSignature\(src\)/);assert.match(js,/decodedSignatures\.size>8/);assert.match(js,/updateSignatureCell\(cell,fields\[k\]\)/);assert.match(js,/const job=\{flush,jpeg,stop\}/);assert.match(js,/if\(stamp!==generation\)return jpeg\(\)/);assert.match(js,/deferRender:check\.returnToFlights===true/);

{
 const v=js.indexOf(' function handNormalize('),end=js.indexOf(' async function handImport(',v);
 assert.ok(v>0&&end>v);
 const normalize=vm.runInNewContext(js.slice(js.indexOf(' function permittedForm('),js.indexOf(' async function clearCbtt('))+js.slice(v,end)+';handNormalize',{ctx:()=>({userId:'B'}),formAllowed:()=>true,standalone:false,HANDOVER_SCHEMA:'sags-ereport-handover-v1',BACKUP_SCHEMA:"sags-ereport-local-backup-v1",handUuid:x=>typeof x==='string'&&x.length===36,validDay:x=>x==='2026-12-14',FORMS:forms,validateLocalBackup:(d,u)=>{assert.equal(d.owner_uid,u);return d.records.map(([k,x])=>[JSON.stringify(k),x])}});
 const id='00000000-0000-4000-8000-000000000001',day='2026-12-14',flight='F1',doc='00000000-0000-4000-8000-000000000002',form='fsags421',sender='A',receiver='B',row={document_id:doc,created_by:sender,revision:1,payload:{fields:{f421_route1:'HAN'}}};
 const packet={schema:'sags-ereport-handover-v1',id,owner_uid:sender,day,flight,form,document_id:doc,snapshot:{id:flight,service_date:day},records:[[['docs',sender,day,flight,form],[row]]]};
 for(const form of ['fsags54','fsags94'])assert.throws(()=>normalize({...packet,form},sender,receiver,id),/CBTT/);
 const result=normalize(packet,sender,receiver,id);
 assert.equal(JSON.parse(result[0][0])[1],receiver);assert.equal(result[0][1][0].created_by,receiver);assert.equal(result[0][1][0].handover_original_created_by,sender);assert.equal(row.created_by,sender);
 assert.throws(()=>normalize({...packet,owner_uid:'C'},sender,receiver,id));assert.throws(()=>normalize({...packet,records:[[['docs',sender,day,'OTHER',form],[row]]]},sender,receiver,id));
 assert.match(js,/handCreateLock/);assert.match(js,/handImported\(c\.userId,id\)/);assert.match(js,/await handImport\(c,p,records,id\);saved=true;await handRpc/);assert.match(js,/handover-fds-review/);assert.match(js,/handScanner/);assert.match(js,/navigator\.share\(\{files:\[file\]\}\)/);
 console.log('PASS QR handover normalization, original author, rejects mismatched flight/sender, lock and acknowledgement wiring');
}

{const start=js.indexOf(' const BULK_CHECK_KEYS='),end=js.indexOf(' function personalNameField(',start);const api=vm.runInNewContext(js.slice(start,end)+';({bulkPlan,markableField})');for(const f of forms){const values={},eligible=f.fields.filter(d=>d.type!=='checkbox'&&api.markableField(d));if(!eligible.length)continue;values[eligible[0].key]=0;for(const action of ['nil','na']){const plan=api.bulkPlan(f.fields,values,action).filter(([,value])=>value!==true);assert.equal(plan.length,eligible.length-1);assert.ok(plan.every(([k])=>k!==eligible[0].key&&api.markableField(f.fields.find(d=>d.key===k))))}}assert.match(js,/bulkPlan\(bulkFields,fields,action,quickRaw\)/);assert.doesNotMatch(js,/Nhóm cần điền/);assert.match(js,/enterKeyHint/);assert.match(js,/function advanceTime/);console.log('PASS whole-form mark plans across all form pages; time Next routing')}

{const a=js.indexOf(' function bbbtSerialText('),b=js.indexOf(' async function bbbtRangeTransaction(',a);const fmt=vm.runInNewContext(js.slice(a,b)+';bbbtSerialText');assert.equal(fmt(1,1),'SAGS CXR 010001');assert.equal(fmt(20,9999),'SAGS CXR 209999');assert.equal(fmt(99,9999),'SAGS CXR 999999');assert.throws(()=>fmt(1,10000));assert.throws(()=>fmt(100,1));assert.doesNotMatch(js,/autoArchive\(/);assert.match(js,/manager_ereport_allocate_bbbt_range/);console.log('PASS six-digit serial format, bounded range, no automatic per-form JSON')}

assert.doesNotMatch(js,/button\('MỞ E-REPORT OFFLINE'/);assert.match(js,/function cleanupPlan/);assert.match(js,/purgeDocKey/);assert.match(js,/lan-purge-paused/);assert.match(js,/SẴN SÀNG OFFLINE · dữ liệu trên máy/);console.log('PASS automatic local-first preparation and account-scoped cleanup guards');

{const a=js.indexOf(' function fullNameValue('),b=js.indexOf(' const accountNameKey=',a);const plan=vm.runInNewContext(js.slice(a,b)+';accountNamePlan');const norm=x=>JSON.parse(JSON.stringify(x)),n='Nguyễn Văn An';assert.deepEqual(norm(plan('fsags421',{},n)),{f421_coordArrName:'NGUYỄN VĂN AN',f421_coordDepName:'NGUYỄN VĂN AN'});assert.deepEqual(norm(plan('fsags423',{coordArrName:'OTHER'},n)),{coordDepName:'NGUYỄN VĂN AN'});assert.deepEqual(norm(plan('fsags551',{},n)),{f551_loadingStaffName:'NGUYỄN VĂN AN'});assert.deepEqual(norm(plan('fsags54',{},n,'',{ld:'AN01'},'AN01','DH')),{FSAGS54_name1:'NGUYỄN VĂN AN'});assert.deepEqual(norm(plan('fsags54',{},n,'',{ls:n},'AN01','DH')),{FSAGS54_name2:'NGUYỄN VĂN AN'});assert.deepEqual(norm(plan('fsags54',{},n,'',{},'AN01','DH')),{});assert.deepEqual(norm(plan('fsags94',{},n)),{clc94_checkedBy:'NGUYỄN VĂN AN'});assert.deepEqual(norm(plan('tvj_gof_035',{},n)),{Name:'NGUYỄN VĂN AN'});for(const [source,duty] of [['fsags421','Co-ordinator'],['fsags423','Co-ordinator'],['fsags551','Loading Supervisor']])assert.deepEqual(norm(plan('bbbt',{},n,source)),{bbbtPerson1:'NGUYỄN VĂN AN',bbbtDuty1:duty});assert.deepEqual(norm(plan('bbbt',{},n)),{bbbtPerson1:'NGUYỄN VĂN AN'});assert.deepEqual(norm(plan('bbbt',{bbbtPerson1:'OTHER'},n,'fsags551')),{});assert.deepEqual(norm(plan('fsags421',{},'')),{});console.log('PASS V5.51 account name, role-safe fields, exact BBBT duty, no signatures')}

{const a=js.indexOf(' function formDateField('),b=js.indexOf(' function unifiedFieldValue(',a);const fmt=vm.runInNewContext(js.slice(a,b)+';({formDateDisplay,formDateStorage})',{validDay:d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d});for(const key of ['date','f421_date','f551_date','bbbtDateText','FSAGS54_flightDate','clc94_flightDate']){const def={key,type:key.endsWith('Date')?'text':key==='bbbtDateText'?'computed':'date'};const iso='2026-12-15',shown='15/12/2026';assert.equal(fmt.formDateDisplay(def,iso),shown);assert.equal(fmt.formDateStorage(def,shown),iso);assert.equal(fmt.formDateDisplay(def,'VJ102 / '+iso),'VJ102 / '+shown);assert.equal(fmt.formDateStorage(def,'VJ102 / '+shown),'VJ102 / '+iso)}assert.equal(fmt.formDateDisplay({key:'remark'},'2026-12-15'),'2026-12-15');assert.equal(fmt.formDateStorage({type:'date'},'31/02/2026'),'31/02/2026');console.log('PASS Vietnamese date display without changing service date or ISO storage')}

{const a=ws.indexOf(' function managerAccountFullName('),b=ws.indexOf(' root.SagsWorkspaceV300.ereportContext=',a);const ctx={managerMemberIdentity:{userId:'u1',fullName:'Nguyễn Văn An'}};const get=vm.runInNewContext(ws.slice(a,b)+';managerAccountFullName',ctx);assert.equal(get({id:'u1',user_metadata:{}}),'Nguyễn Văn An');assert.equal(get({id:'u2',user_metadata:{display_name:'Trần Văn Bình'}}),'Trần Văn Bình');assert.equal(get({id:'u2',email:'example@test.invalid'}),'');assert.equal(get({id:'u1',user_metadata:{full_name:'OLD'}}),'Nguyễn Văn An');assert.match(html,/managerMemberIdentity=\{userId:me\.id,fullName:String\(member\.display_name/);const p=js.indexOf(' function fullNameValue('),q=js.indexOf(' const accountNameKey=',p);const plan=vm.runInNewContext(js.slice(p,q)+';accountNamePlan');assert.deepEqual(JSON.parse(JSON.stringify(plan('fsags423',{sigArr:'already-signed'},'Nguyễn Văn An'))),{coordDepName:'NGUYỄN VĂN AN'});assert.deepEqual(JSON.parse(JSON.stringify(plan('bbbt',{bbbtSigAgent1:'already-signed'},'Nguyễn Văn An','fsags421'))),{});console.log('PASS V5.52 actual ops_members display_name, metadata fallback, UID isolation and signed-name protection')}

assert.match(js,/button\('CHUYỂN BIỂU MẪU',\(\)=>handStart\(\),toolbar\)/);
assert.match(js,/button\('NHẬN BIỂU MẪU',handScanner,toolbar\)/);
assert.match(js,/if\(standalone\)\{for\(const b of \[transferButton,receiveButton\]\)/);
console.log('PASS V5.53 direct handover actions; offline QR gate');

assert.match(js,/storagePanel\.showModal\(\)/);
assert.match(js,/button\('LƯU NHÁP',\(\)=>\{closeStorage\(\);return save\(\)\},storageActions\)/);
assert.match(js,/const versions=row\(storagePanel\)/);
console.log('PASS V5.53 consolidated storage menu and revision controls');

assert.match(js,/er554-chrome/);assert.match(js,/er554-tools/);assert.match(js,/info\.append\(moreButton\)/);console.log('PASS V5.54 scoped Soft Color UI; More remains directly accessible');

assert.match(js,/paper\(form,option.values,false\)/);assert.match(js,/if\(handViewing\(\)\)return draftWrites/);assert.match(js,/async function openHandView/);assert.match(js,/await renderHandViewer\(editor,uid,lock\)/);console.log('PASS V5.55 read-only handover viewer and local draft gate');

{const a=js.indexOf(' function orderedTimeFields('),b=js.indexOf(' const TIME_LABELS=',a);const {orderedTimeFields,timeEntryKeys}=vm.runInNewContext(js.slice(a,b)+';({orderedTimeFields,timeEntryKeys})');const ordered=f=>Array.from(orderedTimeFields(f,f.fields),d=>d.key);for(const code of ['fsags421','fsags423']){const f=forms.find(x=>x.id===code),pre=code==='fsags421'?'f421_':'',actual=ordered(f);assert.deepEqual(actual.slice(0,7),['h5Start','h6Start','h7Start','h8Start','h8Finish','h9Start','h9Finish'].map(x=>pre+x));assert.equal(actual.length,f.fields.filter(x=>x.type==='time').length);assert.equal(new Set(actual).size,actual.length);const reversed=f.fields.filter(x=>x.type==='time').map(x=>x.key).reverse();assert.deepEqual(Array.from(timeEntryKeys(f,reversed)),actual)}
const ls=forms.find(x=>x.id==='fsags551'),q=ordered(ls);assert.deepEqual(q.slice(0,4),['f551_sta','f551_eta','f551_ata1','f551_ata2']);assert.deepEqual(q.slice(q.indexOf('f551_confirmPlannerPlanned'),q.indexOf('f551_confirmPlannerPlanned')+4),['f551_confirmPlannerPlanned','f551_confirmPlannerActual','f551_confirmBagSectionPlanned','f551_confirmBagSectionActual']);for(const f of forms)assert.equal(ordered(f).length,f.fields.filter(d=>d.type==='time').length);console.log('PASS V5.56 actual template geometry, rows 5→6→7→8, Start→Finish and all time field coverage')}
{const a=js.indexOf(' function fullNameValue('),b=js.indexOf(' const accountNameKey=',a);const {fullNameValue,accountNamePlan}=vm.runInNewContext(js.slice(a,b)+';({fullNameValue,accountNamePlan})');assert.equal(fullNameValue('kiennt-cxr'),'');assert.equal(fullNameValue('AN01'),'');assert.equal(fullNameValue('Nguyễn Trung Kiên'),'Nguyễn Trung Kiên');const patch=accountNamePlan('fsags423',{coordArrName:'KIENNT-CXR',coordDepName:'KIENNT-CXR',sigDep:'signed'},'Nguyễn Trung Kiên','','','kiennt-cxr');assert.deepEqual(JSON.parse(JSON.stringify(patch)),{coordArrName:'NGUYỄN TRUNG KIÊN'});assert.deepEqual(JSON.parse(JSON.stringify(accountNamePlan('fsags423',{},'kiennt-cxr'))),{});console.log('PASS V5.56 aliases never prefill, correct unsigned alias only, signed identity unchanged')}

{const a=js.indexOf(' function fullNameValue('),b=js.indexOf(' const accountNameKey=',a),c=js.indexOf(' function bbbtConfirmedName('),d=js.indexOf(' async function prefillAccountName(',c);const f=vm.runInNewContext(js.slice(a,b)+js.slice(c,d)+';bbbtConfirmedName',{signatureValue:v=>v==='valid-sign'});const p={fullName:'Nguyễn Văn An',signature:'valid-sign'};assert.equal(f('Trần Văn Bình',[p],'AN01'),'Trần Văn Bình');assert.equal(f('',[p],'AN01'),'Nguyễn Văn An');assert.equal(f('',[{fullName:'AN01',signature:'valid-sign'}],'AN01'),'');assert.equal(f('',[{fullName:'Nguyễn Văn An'}],'AN01'),'');assert.match(js,/applyDoc\(d\);if\(formId==='bbbt'&&d\.payload\?\.status!=='COMPLETED'/);console.log('PASS V5.63 confirmed BBBT full-name fallback and latest draft only')}

{const a=js.indexOf(' function rosterWriteAllowed('),b=js.indexOf(' function importRoster()',a);const allow=vm.runInNewContext(js.slice(a,b)+';rosterWriteAllowed',{formAllowed:c=>c.canEreport===true});assert.equal(allow({role:'ADMIN',canEreport:true}),true);for(const role of ['DH','KTS','PVHK','KHO','QA','IT','VIEWER'])assert.equal(allow({role,canEreport:true}),false);assert.equal(allow({role:'ADMIN',canEreport:false}),false);assert.equal(allow({role:'ADMIN',canEreport:true},true),false);const sql=fs.readFileSync('server/v566-roster-admin-only.sql','utf8');assert.match(sql,/alter policy roster_insert[\s\S]*?= 'ADMIN'/);assert.match(sql,/alter policy roster_update[\s\S]*?= 'ADMIN'/);assert.doesNotMatch(sql,/\b(?:delete from|drop table|truncate|insert into)\b/i);console.log('PASS V5.66 ADMIN-only roster write, offline denied and data preserved')}

{
 const start=js.indexOf(' function arrivalDelayMinutes(');
 const end=js.indexOf(' function unifiedPatch(',start);
 const {arrivalDelayMinutes,applyArrivalDelay}=vm.runInNewContext(js.slice(start,end)+';({arrivalDelayMinutes,applyArrivalDelay})');
 for(const prefix of ['', 'f421_']){
  const vals=(sta,eta,actual)=>Object.fromEntries([['sta',sta],['eta',eta],['h5Start',actual]].map(([k,v])=>[prefix+k,v]));
  const defs=new Map(['arrDelayYes','arrDelayNo','arrDelayMins','arrRemarks'].map(k=>[prefix+k,true]));
  const next=vals('23:50','00:15+','');
  next[prefix+'arrDelayNo']=true;
  applyArrivalDelay(defs,{},next,new Set([prefix+'eta']));
  assert.equal(next[prefix+'arrDelayYes'],true);
  assert.equal(next[prefix+'arrDelayNo'],'');
  assert.equal(next[prefix+'arrDelayMins'],'25');
  assert.equal(next[prefix+'arrRemarks'],'TÀU VỀ TRỄ');
  const corrected={...next,[prefix+'h5Start']:'23:48'};
  applyArrivalDelay(defs,next,corrected,new Set([prefix+'h5Start']));
  assert.equal(corrected[prefix+'arrDelayYes'],'');
  assert.equal(corrected[prefix+'arrRemarks'],'');
  const manual={...vals('10:00','10:30','10:15'),[prefix+'arrRemarks']:'GHI CHÚ ĐÃ XÁC NHẬN'};
  applyArrivalDelay(defs,{},manual,new Set([prefix+'h5Start']));
  assert.equal(manual[prefix+'arrDelayMins'],'15');
  assert.equal(manual[prefix+'arrRemarks'],'GHI CHÚ ĐÃ XÁC NHẬN');
  assert.equal(arrivalDelayMinutes(vals('00:05','23:58',''),prefix),0);
 }
}

{
 const start=js.indexOf(' function sameSyncBase('),end=js.indexOf(' async function onlineSyncRPC(',start);
 const sameSyncBase=vm.runInNewContext(js.slice(start,end)+';sameSyncBase');
 const baseline={document_id:'doc',at:'initial'};
 assert.equal(sameSyncBase({...baseline},baseline),true);
 assert.equal(sameSyncBase({...baseline,at:'local-edit'},baseline),false);
 assert.equal(sameSyncBase(null,baseline),false);
 const sql=fs.readFileSync('radio/ereport-online-sync.sql','utf8');
 assert.match(sql,/interval '5 minutes'/);
 assert.match(sql,/owner_id=uid and device_id<>p_device and expires_at>clock_timestamp\(\)/);
 assert.match(sql,/cron.schedule\('manager-ereport-online-sync-cleanup','\* \* \* \* \*'/);
}

{const a=js.indexOf(' function rosterAccountPrefix('),b=js.indexOf(' function allowedFlightSource(',a);const {rosterPersonalMatch:match,rosterVisibleFlights:visible}=vm.runInNewContext(js.slice(a,b)+';({rosterPersonalMatch,rosterVisibleFlights})');const ld={id:'1',roster_only:true,roster_names:{ld:'KIENNT'}},cor={id:'2',roster_only:true,roster_names:{cor:'kiennt'}},ls={id:'3',roster_only:true,roster_names:{ls:'KIENNT'}},other={id:'4',roster_only:true,roster_names:{ld:'KIENNT2'}};const rows=[ld,cor,ls,other];assert.equal(match(ld,'kiennt@company.vn'),true);assert.equal(match(cor,'KIENNT.CXR'),true);assert.equal(match(ls,'kiennt'),true);assert.equal(match(other,'KIENNT'),false);assert.equal(visible(rows,'KIENNT',false).length,3);assert.equal(visible(rows,'KIENNT',true).length,4);assert.equal(visible(rows,'UNKNOWN',false).length,0);assert.equal(visible(rows,'KIENNT',false,'4').length,4);console.log('PASS personal ROSTER LD/COR/LS and show all')}

{const start=js.indexOf(' const BULK_CHECK_KEYS='),end=js.indexOf(' function personalNameField(',start);const api=vm.runInNewContext(js.slice(start,end)+';({bulkPlan,checkText})');const defs=[{key:'FSAGS54_check_01',type:'checkbox'},{key:'FSAGS54_check_02',type:'checkbox'},{key:'clc94_check_01',type:'checkbox'},{key:'f551_cargoYes',type:'checkbox'},{key:'f551_cargoNo',type:'checkbox'},{key:'h5Start',label:'Start',type:'time'},{key:'arrPax',label:'Pax',type:'number'}];const plan=JSON.parse(JSON.stringify(api.bulkPlan(defs,{FSAGS54_check_02:'N/A'},'tick')));assert.deepEqual(plan,[['FSAGS54_check_01',true],['clc94_check_01',true]]);assert.equal(api.checkText(true),'✓');console.log('PASS TÍCH BOX only whitelisted empty checklist cells; no conflicting boxes or text changes')}

// 5.99: real queue code, controlled write latency. Keep checkpoints and the latest snapshot.
(async()=>{const src=js.slice(js.indexOf(' function queueLocalDraft('),js.indexOf(' async function rememberSession('));const ctx={setTimeout,Date,Promise,JSON,Error,writes:[],draftWrites:Promise.resolve(),saveSequence:0,saveState:{},pendingDraft:null,activePopup:null,docId:'doc',flightId:'flight',formId:'fsags421',owner:'user',day:'2026-12-19',rev:0,fields:{},quickRaw:{},dirty:true,completedAt:null,exportedAt:null,handViewing:()=>false,formsActive:()=>true,guard:()=>({userId:'user'}),ctx:()=>({userId:'user'}),draftIdentity:()=> 'working',recoveryKey:()=> 'recovery',flightSnapshot:()=>({}),showSaveState:()=>{},msg:()=>{}};ctx.writeDraft=async item=>{ctx.writes.push(item);if(ctx.fail)throw Error('disk failure')};const f=vm.runInNewContext(src+';({queueLocalDraft,flushDraft})',ctx);for(let i=0;i<50;i++){ctx.fields={test:String(i)};f.queueLocalDraft()}await f.flushDraft();assert.equal(ctx.writes.length,1);assert.equal(ctx.writes[0].snapshot.fields.test,'49');assert.equal(ctx.saveState.phase,'saved');ctx.fields={test:'checkpoint'};f.queueLocalDraft(true);ctx.fields={test:'after'};f.queueLocalDraft();await f.flushDraft();assert.equal(ctx.writes.length,3);assert.equal(ctx.writes[1].snapshot.fields.test,'checkpoint');assert.equal(ctx.writes[2].snapshot.fields.test,'after');ctx.fail=true;ctx.fields={test:'retry'};f.queueLocalDraft();await assert.rejects(f.flushDraft(),/Chưa lưu/);assert.equal(ctx.saveState.phase,'error');ctx.fail=false;await f.flushDraft();assert.equal(ctx.writes.at(-1).snapshot.fields.test,'retry');console.log('PASS EREPORT 5.99 autosave: 50 rapid mutations -> 1 write, checkpoint, failure and retry')})().catch(e=>{console.error(e);process.exitCode=1});

// Desktop keeps the original DOM preview and renders the existing PDF raster only on demand.
assert.match(js,/if\(editable&&!desktopPaperMode\(\)\)queueMicrotask/);assert.match(js,/if\(stopped\|\|pending\|\|desktopPaperMode\(\)\)return/);assert.match(js,/finally\{if\(desktopPaperMode\(\)\)job.stop\(\)\}/);assert.match(js,/\['nil','NIL'\],\['na','N\/A'\]/);assert.match(js,/if\(rosterWriteAllowed\(guard\(\),standalone\)\)button\('ĐỔ ROSTER',importRoster,listMode\?rosterHeading:storageTools\)/);

const pcScrollCss=fs.readFileSync('manager-ereport.css','utf8');assert.match(pcScrollCss,/body:has\(#v300Page>\.er560-layout\)/);assert.match(pcScrollCss,/\.er560-pc-active \.er371-paper-wrap\{[\s\S]*?overflow:auto!important;[\s\S]*?contain:layout paint/);

{const a=js.indexOf(' function rosterPlanSource('),b=js.indexOf(' async function rosterLibrary(',a);const {parseDailyRoster,rosterRegistration,rosterBlankPatch}=vm.runInNewContext(js.slice(a,b)+';({parseDailyRoster,rosterRegistration,rosterBlankPatch})');
 const rows=[['Date:','13-Dec-26'],['FlightNo','ArrFlightDate','DepFlightDate','Route','Grnd_Cor','Grnd_Ld','Grnd_Ls','STA','STD','AC REG','ACType','ParkingBay'],['VJ101 102','13-Dec-26','13-Dec-26','HAN-CXR-SGN','TEST','','','0415','0445','vn-a123','A321','52']];const f=parseDailyRoster(rows,'2026-12-13').assignments[0];assert.equal(f.aircraft_reg,'VN-A123');
 const parseRow=(no,pair=true)=>parseDailyRoster([rows[0],rows[1],pair?[no,...rows[2].slice(1)]:[no,'13-Dec-26','','HAN-CXR','TEST','','','0415','','VN-A123','A321','52']],'2026-12-13').assignments[0];
 assert.equal(parseRow('VJ775.',false).id,parseRow('VJ775',false).id);
 assert.equal(parseRow('## VJ775. 776.').departure,'VJ776');for(const no of ['##VJ775. ##VJ776.','VJ775## VJ776##','## VJ775/VJ776']){const f=parseRow(no);assert.equal(f.arrival,'VJ775');assert.equal(f.departure,'VJ776');assert.equal(f.charter,true)}assert.equal(parseRow('##VJ775##',false).arrival,'VJ775');assert.equal(parseRow('VJ775 VJ776.').arrival,'VJ775');
 assert.throws(()=>parseRow('VJ7.75',false));assert.throws(()=>parseRow('VJ775..',false));console.log('PASS dotted roster');
 const map={fsags421:'f421_regn',fsags423:'regn',fsags551:'f551_regn',fsags54:'FSAGS54_acReg',fsags94:'clc94_acReg',tvj_gof_035:'acRegistration',bbbt:'bbbtRegn'};
 for(const [form,key] of Object.entries(map)){assert.equal(rosterRegistration(f,form)[key],'VN-A123');assert.equal(rosterBlankPatch({},f,form,[{key}])[key],'VN-A123');assert.equal(rosterBlankPatch({[key]:'VN-A999'},f,form,[{key}])[key],undefined);assert.equal(rosterRegistration({...f,aircraft_reg:'N/A'},form)[key],undefined)}console.log('PASS V2.0 AC REG header alias, seven mapped fields and no overwrite')}


{const a=js.indexOf(' function rosterPlanSource('),b=js.indexOf(' async function rosterLibrary(',a);const {parseRosterWorkbook,mergeOperationalRoster}=vm.runInNewContext(js.slice(a,b)+';({parseRosterWorkbook,mergeOperationalRoster})');
 const day='2027-01-01',arrHeaders=['No.','FlightNo','Registration','Aircraft','Route','STA','ETA','ATA','C.ON','FlightType','ParkingBay','TotalPax','Booking'];
 const depHeaders=['No.','FlightNo','Registration','Aircraft','Route','STD','ETD','ATD','C.OFF','FlightType','ParkingBay','TotalPax','Booking'];
 const arr=[['ARRIVAL'],[],['Date:','01-Jan-2027'],arrHeaders,[1,'##N888AB','N888AB','GLF5','XSP-CXR','0905','0823','','0830','PAX','59',30,''],[2,'VJ101','VNA123','A321','HAN-CXR','2355','','','','PAX','52',200,''],[3,'VJ103','VNA125','A321','SGN-CXR','0010+','','','','PAX','37',100,'']];
 const dep=[['Date:','01-Jan-2027'],depHeaders,[1,'VJ102','VNA123','A321','CXR-SGN','0035+','','','','PAX','52',200,'0/0/220']];
 const xlsx={utils:{sheet_to_json:x=>x}},book=Sheets=>({Sheets,SheetNames:Object.keys(Sheets)});
 const p=parseRosterWorkbook(book({ARRIVAL:arr,Sheet1:[[]]}),xlsx,day);
 assert.equal(p.source,'operations');assert.equal(p.assignments.length,3);assert.equal(p.issues.length,0);assert.equal(p.assignments[0].arrival,'N888AB');assert.equal(p.assignments[0].charter,true);assert.equal(p.assignments[0].chocked,true);assert.equal(p.assignments[2].sta_min,1450);assert.equal(p.assignments[2].roster_plan.arrival_date,'2027-01-02');assert.equal(p.assignments[1].roster_names.cor,'');assert.ok(!('actual_pax' in p.assignments[0]));
 assert.throws(()=>parseRosterWorkbook(book({ARRIVAL:arr}),xlsx,'2027-01-02'),/khác ngày/);
 const all=parseRosterWorkbook(book({ArrivalExport:arr,DepartureExport:dep,Sheet1:[[]]}),xlsx,day);assert.equal(all.assignments.length,4);assert.equal(all.assignments[3].departure,'VJ102');assert.equal(all.assignments[3].std_min,1475);
 const bad=arr.map(r=>r.slice());bad[4][1]='NOT A FLIGHT';const invalid=parseRosterWorkbook(book({ARRIVAL:bad}),xlsx,day);assert.equal(invalid.issues.length,1);
 const daily=[['Date:','01-Jan-2027'],['FlightNo','ArrFlightDate','DepFlightDate','Route','STA','STD','ACRegNo','ACType','ParkingBay','Grnd_Cor','Grnd_Ld','Grnd_Ls'],['VJ101 VJ102','01-Jan-2027','02-Jan-2027','HAN-CXR-SGN','2355','0035+','VNA123','A321',52,'ASSIGNED','LD01','LS01']];
 const assigned=parseRosterWorkbook(book({CustomRoster:daily,ARRIVAL:arr}),xlsx,day);assert.equal(assigned.source,'daily');assert.equal(assigned.assignments.length,1);
 const original=assigned.assignments[0],m=mergeOperationalRoster([original],all.assignments,day);assert.equal(m.inserted,2);assert.equal(m.matched,2);assert.equal(m.assignments.length,3);assert.equal(m.assignments[0].id,original.id);assert.equal(m.assignments[0].departure,'VJ102');assert.equal(m.assignments[0].roster_names.cor,'ASSIGNED');assert.equal(m.assignments[0].roster_plan.booking,'0/0/220');assert.equal(original.roster_plan.booking,'');
 const repeated=mergeOperationalRoster(m.assignments,all.assignments,day);assert.equal(repeated.inserted,0);assert.equal(repeated.assignments.length,3);
 assert.throws(()=>mergeOperationalRoster([original,{...original,id:'duplicate'}],p.assignments,day),/không duy nhất/);
 assert.throws(()=>parseRosterWorkbook(book({A:arr,B:arr}),xlsx,day),/Nhiều sheet/);
 assert.throws(()=>parseRosterWorkbook(book({DAILY_ROSTER:[['bad']],ARRIVAL:arr}),xlsx,day),/DAILY_ROSTER/);
 const importer=js.slice(js.indexOf(' function importRoster(){'),js.indexOf(' async function loadFlights('));assert.match(importer,/mergeOperationalRoster\(/);assert.match(importer,/\.eq\('updated_at',previous\.data\.updated_at\)/);assert.match(importer,/if\(!saved\.data\)throw Error/);assert.match(importer,/showAllRoster=true/);
 console.log('PASS DAILY_ROSTER / ARRIVAL / DEPARTURE header detection, charter registration, midnight, date guard, preserve role/turnaround/ID and partial merge');
}


