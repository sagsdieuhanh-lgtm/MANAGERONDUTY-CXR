'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const lum=hex=>{const [r,g,b]=hex.match(/\w\w/g).map(s=>parseInt(s,16)/255).map(k=>k<=0.04045?k/12.92:((k+0.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const pairs=[
 ['v300-workspace.css','#455d70','#f3f7f9'],
 ['v300-workspace.css','#425c6b','#f3f8fb'],
 ['v224-staff-ui.css','#405a69','#edf3f7'],
 ['v21-shuttle.css','#435e6c','#f2f8fb'],
 ['manager-login-v387.css','#526575','#ffffff']
];
for(const [file,fg,bg] of pairs){assert.ok(read(file).includes(fg),file);assert.ok(contrast(fg,bg)>=4.5,file);console.log(file,fg,bg,contrast(fg,bg).toFixed(2))}
const admin=read('rns-admin.js');
const csv=vm.runInNewContext(admin.slice(admin.indexOf(' const csvCell='),admin.indexOf(' function exportAccounts('))+';csvCell');
for(const raw of ['=1+1','+123','-123','@test','\t=1','\r=1','\n=1'])assert.equal(csv(raw),'"\''+raw+'"');
assert.equal(csv('A" B'),'"A"" B"');
assert.equal(csv('Nguyễn Văn An'),'"Nguyễn Văn An"');
const ws=read('v300-workspace.js'),zalo=read('shuttle-zalo-web.js');
assert.match(ws,/el\.dataset\.adminSection='system';el\.hidden=node\.dataset\.adminTab!=='system'/);
assert.match(admin,/zalo\.dataset\.adminSection='system'/);
assert.match(zalo,/box\.closest\('#tab-admin'\)\?\.dataset\.adminTab!=='system'/);
assert.match(admin,/adminPanel\.dataset\.adminTab=tab/);
assert.match(admin,/bulkDetails\.open=true/);
assert.match(admin,/header\.hidden=true/);
assert.match(admin,/paStatsDisclosure/);
assert.match(read('index.html'),/min-width:768px\)\{body\.v300-ready:has\(#v300Page:not\(\[hidden\]\)>.v407-home-page\) #managerCopyright\{position:static\}/);
console.log('PASS audit phase 2 source contrast, CSV export, system tab and disclosure guards');
