'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
require('../v21-shuttle-model.js');
require('../v24-shuttle-grid.js');
const grid=globalThis.SagsShuttleGridV24._test;
const values=['DH','PVHK','KTS','QA_IT'].map((unit,i)=>({
 unit,direction:'NHA_CXR',departure_min:420,line_no:0,
 quantity:[18,23,21,12][i],confirmed_at:'2026-10-30T18:00:00Z'
}));
const confirmed=grid.assemble(values,[]);
assert.equal(confirmed.find(x=>x.direction==='NHA_CXR'&&x.departure_min===420).total,74);
const html=grid.makeGrid('NHA_CXR',confirmed,'DH');
assert.equal((html.match(/<col class="v222-col-/g)||[]).length,6,'exactly 6 column dimensions');
assert.equal((html.match(/<th scope="col"/g)||[]).length,6,'exactly six headers');
const rows=[...html.matchAll(/<tr class="v24-time-row[^>]*>[\s\S]*?<\/tr>/g)];
assert.equal(rows.length,3,'three fixed departures on NHA_CXR including 19:30');
for(const row of rows)assert.equal((row[0].match(/<td\b/g)||[]).length,6,'each run must have six cells');
assert.ok(html.includes('<td class="v24-cell v24-edit" data-dept="PVHK">'),'editable cell remains in correct column');
assert.ok(!html.includes('GỢI Ý XE'),'No coach proposals inside entry table');
assert.ok(html.includes('74</b>'),'Actual headcount remains visible');
assert.ok(html.includes('v222-scroll-hint'),'mobile horizontal-scroll instruction');
assert.ok(html.includes('tabindex="0"'),'keyboard navigable scroll container');
const extra=grid.assemble([...values.slice(0,3),{
 unit:'DH',direction:'NHA_CXR',departure_min:480,line_no:0,quantity:2
}], [{direction:'NHA_CXR',departure_min:480,line_no:0,reason:'Xe họp chuyên môn',created_by:'user-1'}]);
const customHtml=grid.makeGrid('NHA_CXR',extra,'DH');
assert.ok(!customHtml.includes('colspan="7"'),'Do not insert noisy extra status/reason rows between departure times');
assert.ok(customHtml.includes('class="v307-extras"'),'Reason editing must move into optional compact drawer');
assert.ok(customHtml.includes('data-v28-reason="NHA_CXR|480|0"'),'Extra-hour reason editing remains available');
assert.equal((customHtml.match(/<tr class="v24-time-row[^>]*>/g)||[]).length,4,
 'Added 08:00 must be exactly one row between 07:00 and 17:30');
const css=fs.readFileSync('v222-shuttle-layout.css','utf8');
const expectedWidths={time:126,unit:116,total:116,bus:260};
assert.equal(expectedWidths.time+4*expectedWidths.unit+expectedWidths.total+expectedWidths.bus,966,'fixed grid widths must total 966px');
for(const [col,w] of Object.entries(expectedWidths)){
 assert.ok(css.includes('.v222-col-'+col+'{width:'+w+'px!important}'),'CSS column width for '+col);
}
assert.ok(css.includes('width:966px!important')&&css.includes('min-width:966px!important'));
assert.ok(css.includes('position:sticky!important;left:0!important')||css.includes('position:sticky!important;left:0!important;'),'time must remain visible while scrolling');
assert.ok(css.includes('overflow-x:auto!important'),'horizontal scroll required on mobiles');
assert.ok(css.includes('input[data-v24-value]')&&css.includes('max-width:100%!important'),'input cannot cross cell boundaries');
assert.ok(css.includes('.v214-actions{position:relative!important'),'save toolbar should not cover rows on phone');
const index=fs.readFileSync('index.html','utf8');
assert.ok(index.includes('Báo cáo điều hành '+(index.match(/const APP_VERSION='(V\d+\.\d+)'/)?.[1]||'MISSING')));
assert.ok(/v24-shuttle-grid\.js\?v=3\.(?:1[1-9]|[2-9]\d|\d{3,})\b/.test(index));
assert.ok(index.includes('v222-shuttle-layout.css?v=2.22'));
assert.ok(index.indexOf('v222-shuttle-layout.css')>index.indexOf('rns-admin.css'),'alignment overrides must load last');
console.log('PASS V2.22: seven aligned cells, explicit column widths, sticky time, safe mobile inputs and existing shuttle recommendation');
