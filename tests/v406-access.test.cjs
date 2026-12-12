const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const api=require('../v406-report-permissions.js');
const ctx={window:{SagsReportPermissionsV406:api},me:{id:'fixture'},managerRnsAllowed:false};
vm.runInNewContext(fs.readFileSync('v300-workspace.js','utf8'),ctx);
const open=ctx.window.SagsWorkspaceV300._test.canOpen;
assert.equal(api.all.length,7);
for(const unit of ['DH','KTS','PVHK','KHO','QA','IT','VIEWER','ADMIN']){
 ctx.unit=unit;
 for(let mask=0;mask<128;mask++){
  const keys=ctx.managerReportPermissions=api.all.filter((_,i)=>mask&(1<<i));
  for(const key of api.all)assert.equal(open(key),unit==='ADMIN'||keys.includes(key));
  assert.equal(open('overview'),open('report'));
  assert.equal(open('admin'),unit==='ADMIN');
  assert.equal(open('read-sign'),false);
  assert.deepEqual(api.effective(unit,keys,false),[]);
 }
}
assert.deepEqual(api.effective('DH',null),api.all);
assert.deepEqual(api.effective('VIEWER',null),['report','analysis','shuttle']);
ctx.unit='RNS_ONLY';
assert.equal(open('read-sign'),true);
assert.ok(!api.all.some(open));
ctx.me=null;
assert.ok(!open('read-sign'));
