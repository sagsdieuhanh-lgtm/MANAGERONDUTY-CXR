// Only loaded in the local test build. No request bodies, headers, URLs or filenames.
const trace=(()=>{
 let tail=Promise.resolve();
 const run=fn=>tail=tail.then(fn).catch(()=>{});
 const key='local-fds-trace';
 const save=x=>chrome.storage.session.set({[key]:x});
 const read=async()=> (await chrome.storage.session.get(key))[key];
 function start(tab){
  return run(async()=>{
   await save({start:Date.now(),tabs:[tab],events:[]});
   await chrome.alarms.create(key,{delayInMinutes:10});
  });
 }
 function push(tab,event){
  return run(async()=>{
   const x=await read();
   if(!x||!x.tabs.includes(tab))return;
   x.events.push({ms:Date.now()-x.start,tab,...event});
   x.events=x.events.slice(-500);
   await save(x);
  });
 }
 function state(batch){
  return run(async()=>{
   const x=await read();if(!x)return;
   if(batch){
    x.tabs=[batch.tab,batch.listTab,...Object.keys(batch.receipts||{}).map(Number)].filter(Number.isInteger);
    x.events.push({ms:Date.now()-x.start,phase:batch.phase,index:batch.index,tab:batch.tab,popup:!!batch.popup});
    await save(x);
   }else{
    await chrome.alarms.clear(key);
    const url='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(x.events,null,2));
    await chrome.downloads.download({url,filename:'FDS-log.json',conflictAction:'uniquify',saveAs:false});
    await chrome.storage.session.remove(key);
   }
  });
 }
 chrome.alarms.onAlarm.addListener(a=>{if(a.name===key)void state(null)});
 for(const event of ['onBeforeRequest','onBeforeRedirect','onCompleted','onErrorOccurred']){
  chrome.webRequest[event].addListener(d=>{
   const path=new URL(d.url).pathname;
   const page=/\/DisplayPage\.aspx$/i.test(path)?'detail':/\/FileDoc\/(default\.aspx)?$/i.test(path)?'list':/login/i.test(path)?'login':'other';
   void push(d.tabId,{event,page,id:d.requestId,method:d.method,status:d.statusCode,error:d.error,type:d.type});
  },{urls:['https://web.sagscxr.vn/FDS/*'],types:['main_frame','sub_frame','xmlhttprequest','other']});
 }
 return {start,state,push};
})();
