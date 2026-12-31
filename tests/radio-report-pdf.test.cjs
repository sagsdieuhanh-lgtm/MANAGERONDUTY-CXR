'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const api=require('../radio/report-pdf.js');
const make=(device,duty_day,signed_at,extra={})=>({device,duty_day,signed_at,request_id:device+signed_at,shift:'PM',actor_name:'Nguyễn Trọng Đạt',state:'OPEN',label:'Đang giữ',...extra});
const a=make('DH10','2026-12-30','2026-12-30T18:30:00+07:00'),b=make('DH2','2026-12-29','2026-12-29T18:30:00+07:00',{state:'PROXY',label:'Trả thay',returned_by:'Nguyễn Trung Kiên',returned_at:'2026-12-30T08:12:00+07:00'}),c=make('DH2','2026-12-30','2026-12-30T19:00:00+07:00');
assert.deepEqual(api.sortRows([a,c,b]),[b,c,a]);assert.deepEqual(api.pairCells(b).slice(0,7),['29/12/2026','DH2','Tối','Nguyễn Trọng Đạt','29/12/2026 18:30:00','Nguyễn Trung Kiên','30/12/2026 08:12:00']);assert.equal(api.pairCells(c)[6],'—');
const fakeCanvas=()=>({width:0,height:0,getContext:()=>({scale(){},fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},measureText:s=>({width:s.length*6.5})}),toDataURL:()=> 'data:image/jpeg;base64,/9j/2Q=='});
function check(r){const s=Buffer.from(r.bytes).toString('latin1');assert.ok(s.startsWith('%PDF-1.4'));assert.match(s,new RegExp('/Count '+r.pageCount+' /Kids'));const x=Number(s.match(/startxref\n(\d+)/)[1]);assert.equal(s.slice(x,x+4),'xref');const offsets=[...s.slice(x).matchAll(/^(\d{10}) 00000 n /gm)].map(x=>Number(x[1]));offsets.forEach((o,i)=>assert.ok(s.slice(o).startsWith((i+1)+' 0 obj')))}
let r=api.build({rows:Array.from({length:34},(_,i)=>make('DH'+i,'2026-12-30','2026-12-30T18:00:00+07:00')),createCanvas:fakeCanvas});assert.equal(r.pageCount,1);check(r);
r=api.build({rows:Array.from({length:120},(_,i)=>make('DH'+i,'2026-12-30','2026-12-30T18:00:00+07:00')),createCanvas:fakeCanvas});assert.ok(r.pageCount>1);check(r);
r=api.build({rows:[],createCanvas:fakeCanvas});assert.equal(r.pageCount,1);check(r);
const js=fs.readFileSync(path.join(__dirname,'../radio/sign-only.js'),'utf8');assert.doesNotMatch(js,/window\.print\(/);assert.match(js,/RadioReportPDF\.build/);assert.match(js,/RadioReportPDF\.download/);
console.log('PASS radio PDF paired timestamps, chronological/numeric order, one-page and multi-page output, PDF xref, no print dialog');

