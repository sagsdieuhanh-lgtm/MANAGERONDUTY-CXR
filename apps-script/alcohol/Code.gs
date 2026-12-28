// MANAGER V2.24 TEST ONLY: no signing, no official report writes.
const OWNER = 'CONFIGURE_OWNER_EMAIL';
const TEST_FOLDER_ID = 'CONFIGURE_PRIVATE_TEST_FOLDER_ID';
const OFFICIAL_ROOT = '1rhs7pALpsE94DrFuGQgS9pn1fK1oEA_B';
const BRIDGE = 'https://ivixjhwghprfxdtaupxc.supabase.co/functions/v1/manager-alcohol-test-bridge';
function digest_(bytes) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes).map(b => ('0' + ((b+256)%256).toString(16)).slice(-2)).join(''); }
function assertOwner_() { if (Session.getEffectiveUser().getEmail().toLowerCase() !== OWNER) throw new Error('WRONG_ACCOUNT'); }
function testFolder_() {
 const folder=DriveApp.getFolderById(TEST_FOLDER_ID), parents=folder.getParents();
 if(folder.getId()===OFFICIAL_ROOT || folder.getName()!=='MANAGER_AUTO_ALCOHOL_TEST_V224' || folder.isTrashed() || !parents.hasNext() || parents.next().getId()!==DriveApp.getRootFolder().getId() || parents.hasNext()) throw new Error('TEST_FOLDER_MISMATCH');
 return folder;
}
function writeVerified_(folder, name, bytes) {
 const hash=digest_(bytes), same=folder.getFilesByName(name); let f;
 if(same.hasNext()){f=same.next();if(same.hasNext())throw new Error('DUPLICATE_FILE');}
 else f=folder.createFile(Utilities.newBlob(bytes,'application/pdf',name));
 const fresh=DriveApp.getFileById(f.getId()), parents=fresh.getParents();
 if(!parents.hasNext()||parents.next().getId()!==folder.getId()||parents.hasNext()||fresh.isTrashed()||fresh.getName()!==name||fresh.getMimeType()!=='application/pdf'||fresh.getSize()!==bytes.length||digest_(fresh.getBlob().getBytes())!==hash)throw new Error('VERIFY_FAILED');
 return {id:fresh.getId(),sha256:hash,size:bytes.length,name:name};
}
function callBridge_(body) {
 const token=ScriptApp.getIdentityToken(); if(!token)throw new Error('IDENTITY_REQUIRED');
 const r=UrlFetchApp.fetch(BRIDGE,{method:'post',contentType:'application/json',payload:JSON.stringify(body),headers:{Authorization:'Bearer '+token},followRedirects:false,muteHttpExceptions:true});
 if(r.getResponseCode()!==200)throw new Error('BRIDGE_HTTP_'+r.getResponseCode());
 const j=JSON.parse(r.getContentText());if(j.mode!=='TEST_ONLY')throw new Error('NOT_TEST');return j;
}
function syncTestDrafts() {
 assertOwner_();const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
 try {
  const folder=testFolder_(), jobs=callBridge_({action:'claim'}).jobs;
  if(!Array.isArray(jobs)||jobs.length>2)throw new Error('BAD_QUEUE');
  for(const j of jobs){
   try {
    if(j.service_date!=='2027-01-01'||!['S','T'].includes(j.shift)||!/^[a-f0-9]{64}$/.test(j.sha256)||typeof j.base64!=='string'||j.base64.length>1398104)throw new Error('BAD_JOB');
    const bytes=Utilities.base64Decode(j.base64);
    if(bytes.length<100||bytes.length>1048576||bytes.length!==j.size||digest_(bytes)!==j.sha256||Utilities.newBlob(bytes.slice(0,5)).getDataAsString()!=='%PDF-')throw new Error('BAD_PDF');
    const file=writeVerified_(folder,'TEST_DRAFT_'+j.service_date+'_'+j.shift+'.pdf',bytes);
    if(callBridge_({action:'ack',shift:j.shift,sha256:j.sha256,drive_id:file.id}).ok!==true)throw new Error('ACK_FAILED');
    console.log(JSON.stringify(file));
   }catch(e){console.log('TEST_JOB_FAILED');}
  }
  console.log('TEST_QUEUE_COUNT='+jobs.length);
 }finally{lock.releaseLock();}
}
// Explicit test retry only; bounded database claims. No official recurring upload.
function enableTestRetry() {
 assertOwner_(); if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='syncTestDrafts'))ScriptApp.newTrigger('syncTestDrafts').timeBased().everyMinutes(5).create();
}
function disableTestRetry() { assertOwner_(); for(const t of ScriptApp.getProjectTriggers())if(t.getHandlerFunction()==='syncTestDrafts')ScriptApp.deleteTrigger(t); }
