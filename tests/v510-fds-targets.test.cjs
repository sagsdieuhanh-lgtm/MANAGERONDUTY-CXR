'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const A=require('../v510-fds-targets.js');
assert.equal(fs.readFileSync('v510-fds-targets.js','utf8'),fs.readFileSync('fds-extension/targets.js','utf8'));
const source={service_date:'2026-12-12',arrival:'TW037',departure:'TW038',arrival_route:'TAE-CXR',departure_route:'CXR-TAE',aircraft_reg:'HL8379',sta_min:1395,std_min:1475};
const [arr,dep]=A.targets(source);
assert.equal(arr.date,'2026-12-12');assert.equal(dep.date,'2026-12-13');assert.equal(arr.kind,'ARR');assert.equal(dep.kind,'DEP');assert.ok(arr.ready&&dep.ready);assert.equal(arr.slot,'CR');assert.equal(dep.slot,'CR');
assert.ok(A.matchTarget(dep,{...dep,reg:'HL-8379'}));assert.ok(!A.matchTarget(dep,{...dep,kind:'ARR'}));assert.ok(!A.matchTarget(dep,{...dep,date:'2026-12-12'}));assert.ok(!A.matchTarget(dep,{...dep,flight:'TW046'}));assert.ok(!A.matchTarget(dep,{...dep,route:'CXR-CJJ'}));assert.ok(A.matchTarget(dep,{...dep,reg:'HL8070'}));assert.match(A.registrationWarning(dep,{...dep,reg:'HL8070'}),/HL8379.*HL8070/);assert.equal(A.registrationWarning(dep,{...dep,reg:'HL-8379'}),'');assert.ok(A.registrationWarning(dep,{...dep,reg:''}));
assert.equal(A.actualDate(source.service_date,'0035+'),'2026-12-13');assert.equal(A.actualDate(source.service_date,'0035'),'2026-12-12');assert.equal(A.actualDate(source.service_date,'25:00'),null);assert.equal(A.actualDate(source.service_date,''),null);
assert.ok(A.matchHeading(dep,'TW038 / 13 Dec 2026'));assert.ok(!A.matchHeading(dep,'TW038 / 12 Dec 2026'));assert.ok(!A.matchHeading(dep,'TW046 / 13 Dec 2026'));
assert.equal(A.parseDate('12-Dec-2026'),'2026-12-12');assert.equal(A.parseDate('31-Feb-2026'),null);assert.equal(A.dateLabel('2026-12-12'),'12-Dec-2026');
assert.ok(A.missingCR('Thiếu :GD,LS,PM,CM,PNL,ADL,OD,CR.'));assert.ok(!A.missingCR('Thiếu : GD,LS,PM'));assert.ok(!A.missingCR('CR'));assert.ok(!A.missingCR(''));
assert.equal(A.targets({...source,departure:null}).length,1);assert.equal(A.targets({...source,arrival:null}).length,1);
assert.ok(A.targets({...source,aircraft_reg:'TBA'}).every(x=>x.ready&&x.regWarning));assert.ok(!A.targets({...source,arrival_route:null})[0].ready);assert.ok(!A.targets({...source,std_min:null})[1].ready);
assert.ok(!A.targets({...source,manual:true,std_min:35})[1].ready);
assert.equal(A.targets({...source,service_date:'2026-02-31'}).length,0);
const manifest=JSON.parse(fs.readFileSync('fds-extension/manifest.json','utf8'));
assert.equal(manifest.manifest_version,3);assert.deepEqual([...manifest.permissions].sort(),['storage','webNavigation']);assert.deepEqual(manifest.host_permissions,['https://web.sagscxr.vn/FDS/FileDoc/*','https://sagsdieuhanh-lgtm.github.io/MANAGERONDUTY-CXR/*']);assert.equal(manifest.version,'2.0.14');assert.ok(!JSON.stringify(manifest).includes('<all_urls>'));
const js=fs.readFileSync('v371-ereport.js','utf8');assert.ok(js.includes('await queueFdsPDF(blob,filename'));assert.ok(js.includes('localRecord(fdsPrefKey(uid))!==true'));assert.ok(js.includes('v510-fds-targets.js?v=5.45'));
assert.ok(fs.readFileSync('index.html','utf8').includes('v510-fds-targets.js?v=5.45'));
assert.ok(fs.readFileSync('ereport-offline/index.html','utf8').includes('v510-fds-targets.js?v=5.45'));
assert.ok(fs.readFileSync('ereport-offline/sw.js','utf8').includes('v510-fds-targets.js?v=5.45'));
console.log('PASS V5.1 ARR/DEP independent targets, exact dates, route guard, reg warning, CR-only and offline cache');

// Shared guard: UI and upload must both skip mobile even when a mouse is attached.
{
 const vm=require('node:vm');const src=js.slice(js.indexOf(' function isFdsPC(){'),js.indexOf(' async function fdsSettings(host){'));
 const eligible=(navigator,fine=true)=>vm.runInNewContext(src+'\nisFdsPC()', {window:{navigator},matchMedia:()=>({matches:fine})});
 assert.equal(eligible({userAgent:'Mozilla Windows NT 10.0',platform:'Win32',maxTouchPoints:0}),true);
 assert.equal(eligible({userAgent:'Mozilla Windows NT 10.0',platform:'Win32',maxTouchPoints:10}),true);
 assert.equal(eligible({userAgent:'Mozilla Android 15',platform:'Linux armv8l'}),false);
 assert.equal(eligible({userAgent:'Mozilla iPhone',platform:'iPhone'}),false);
 assert.equal(eligible({userAgent:'Mozilla Macintosh',platform:'MacIntel',maxTouchPoints:5}),false);
 assert.equal(eligible({userAgent:'Mozilla Linux',userAgentData:{mobile:true}}),false);
 assert.equal(eligible({userAgent:'Mozilla Linux'},false),false);
 assert.equal(js.split('if(!window.SagsFdsV51||!isFdsPC())return').length,3);
}

 // Main-world warning guard: scoped to an armed upload and exact known information alert.
 {const vm=require('node:vm'),src=fs.readFileSync('fds-extension/warning.js','utf8'),key='sags-fds-auto-warning-v206',data=new Map(),calls=[];
 const url='https://web.sagscxr.vn/FDS/FileDoc/DisplayPage.aspx?id=123',window={alert:x=>calls.push(x)};
 vm.runInNewContext(src,{window,URL,location:{href:url},sessionStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}});
 window.alert('Thiếu dữ liệu');assert.equal(calls.length,1);
 data.set(key,JSON.stringify({id:'test',url,until:Date.now()+90000,warnings:[]}));
 window.alert('Thiếu dữ liệu: GD, LS');assert.equal(calls.length,1);assert.match(JSON.parse(data.get(key)).warnings[0],/Thiếu dữ liệu/);
 window.alert('Xác nhận xóa dữ liệu');assert.equal(calls.length,2);
 window.alert('Lỗi kết nối');assert.equal(calls.length,3);
 data.set(key,JSON.stringify({id:'test',url,until:0,warnings:[]}));window.alert('Thiếu dữ liệu');assert.equal(calls.length,4);
 }


{const worker=fs.readFileSync('fds-extension/worker.js','utf8'),adapter=fs.readFileSync('fds-extension/fds.js','utf8');assert.doesNotMatch(worker,/chrome\.tabs\.reload\(/);assert.doesNotMatch(adapter,/location\.reload\(/);assert.match(worker,/async function navigateFreshGet/);assert.match(worker,/webNavigation\.getFrame/);assert.match(worker,/autoReplaceRefresh/);assert.match(adapter,/form\.method='GET'/);console.log('PASS no POST resubmission; verified neutral GET navigation and delete recovery');}
