const assert=require('node:assert/strict');
require('./cxr-roster.test.cjs');
module.exports=async(browser,dir)=>{
 for(const manager of [true,false]){
  const p=await browser.newPage({viewport:{width:manager?1366:390,height:820}});
  p.setDefaultTimeout(4000);
  await p.setContent('<body style="margin:0"><div id="host"></div>');
  await p.addScriptTag({path:'cxr-roster.js'});
  await p.evaluate(manager=>{
   const group=(size,code)=>({dates:Array.from({length:7},(_,i)=>'2026-12-'+(14+i)),rows:Array.from({length:size},(_,i)=>[code+i,['S','C','NT','F','F','C','S']])});
   const data={manager,groups:[manager?group(7,'CB'):null,group(21,'NV')],grants:{2026:{NV0:[14,2]}},holidays:{},synced:'2026-12-19'};
   window.CxrRoster.mount(document.querySelector('#host'),{rpc:async()=>({data})});
  },manager);
  await p.locator('#date').fill('2026-12-19');
  assert.equal(await p.locator(manager?'tbody tr':'.mr-person').count(),manager?28:21);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.screenshot({path:dir+'/roster-'+manager+'.png'});
  for(const id of ['prev','next','period'])await p.locator('#'+id).click();
  await p.locator('.ratio').first().click();
  if(manager){
   await p.locator('#edit').click();await p.locator('#v0-0').fill('14');await p.locator('#cancel').click();
  }else assert.equal(await p.locator('#edit').count(),0);
  await p.locator('#search').fill('NV0');assert.equal(await p.locator(manager?'tbody tr':'.mr-person').count(),1);
  await p.locator('#leave').click();
  assert.equal(await p.locator('.person').count(),1);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.locator('.person').click();await p.locator('#closeLeaveDialog').click();
  await p.locator('#next').click();assert.equal(await p.locator('#month').inputValue(),'2027-01');
  await p.close();
 }
};

