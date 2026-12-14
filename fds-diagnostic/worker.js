const filter={urls:['https://web.sagscxr.vn/FDS/*'],types:['main_frame','sub_frame','xmlhttprequest','other']};
const page=url=>{
 const u=new URL(url);
 if(u.origin!=='https://web.sagscxr.vn')return 'external';
 if(/\/DisplayPage\.aspx$/i.test(u.pathname))return 'detail';
 if(/^\/fds\/filedoc\/(default\.aspx)?$/i.test(u.pathname))return 'list';
 return /login/i.test(u.pathname)?'login':'other';
};
let queue=Promise.resolve();
function record(row){
 const time=Date.now();
 queue=queue.catch(()=>{}).then(async()=>{
  const {start,events=[]}=await chrome.storage.session.get(['start','events']);
  if(!start||time<start||time-start>=900000)return;
  await chrome.storage.session.set({events:[...events.slice(-499),{ms:time-start,...row}]});
 });
 return queue;
}
for(const event of ['onBeforeRequest','onBeforeRedirect','onCompleted','onErrorOccurred']){
 chrome.webRequest[event].addListener(d=>{
  if(d.tabId<0)return;
  record({event,tab:d.tabId,id:d.requestId,method:d.method,type:d.type,page:page(d.url),
   status:d.statusCode,error:d.error,redirect:d.redirectUrl?page(d.redirectUrl):undefined});
 },filter);
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(s.tab&&s.url?.startsWith('https://web.sagscxr.vn/FDS/FileDoc/')){
  record({event:'DOM',tab:s.tab.id,parent:s.tab.openerTabId,window:s.tab.windowId,page:page(s.url),observation:m}).then(()=>reply(true));
  return true;
 }
 if(s.url!==chrome.runtime.getURL('panel.html'))return;
 queue=queue.catch(()=>{}).then(async()=>{
  if(m==='start')await chrome.storage.session.set({start:Date.now(),events:[]});
  if(m==='stop')await chrome.storage.session.set({start:0});
  if(m==='clear')await chrome.storage.session.remove(['start','events']);
  const {start,events=[]}=await chrome.storage.session.get(['start','events']);
  reply({active:!!start&&Date.now()-start<900000,count:events.length,events:m==='stop'?events:undefined});
 });
 return true;
});
