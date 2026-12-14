const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const data={},events={},downloads=[];
const webRequest={};
for(const k of ['onBeforeRequest','onBeforeRedirect','onCompleted','onErrorOccurred'])webRequest[k]={addListener:f=>events[k]=f};
const chrome={webRequest,storage:{session:{get:async()=>structuredClone(data),set:async v=>Object.assign(data,v),remove:async k=>delete data[k]}},
 alarms:{create:async()=>{},clear:async()=>{},onAlarm:{addListener:f=>events.alarm=f}},
 downloads:{download:async o=>downloads.push(JSON.parse(decodeURIComponent(o.url.split(',')[1])))}};
const trace=vm.runInNewContext(fs.readFileSync(__dirname+'/trace.js','utf8')+';trace',{chrome,URL});
(async()=>{
 await trace.start(1);
 await trace.state({tab:2,listTab:1,index:0,phase:'detail'});
 for(const tabId of [2,99])events.onCompleted({tabId,url:'https://web.sagscxr.vn/FDS/FileDoc/DisplayPage.aspx?id=secret',method:'POST',requestId:'1',statusCode:200});
 await trace.push(2,{dom:{event:'change',role:'CR'}});
 await trace.state(null);await trace.state(null);
 assert.equal(downloads.length,1);
 assert.equal(downloads[0].length,3);
 assert.equal(downloads[0][1].status,200);
 assert.equal(downloads[0][1].tab,2);
 assert(!JSON.stringify(downloads).includes('secret'));
 assert.equal(Object.keys(data).length,0);
 console.log('PASS trace mock');
})()
