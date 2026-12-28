// V2.25 routing preflight: read-only for the official archive, TEST-only writes.
// This file is an additive Apps Script module. Do not install a trigger for it.
function directParent_(folder, expectedId) {
  const parents=folder.getParents();
  return parents.hasNext() && parents.next().getId()===expectedId && !parents.hasNext();
}
function resolveMonthV225_(yearFolder,date,expectedYearFolderId) {
  if(typeof date!=='string'||! /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new Error('INVALID_DATE');
  if(yearFolder.isTrashed()||yearFolder.getId()!==expectedYearFolderId||yearFolder.getName()!==date.slice(0,4))throw new Error('YEAR_MISMATCH');
  const month=String(Number(date.slice(5,7)));
  const rx=new RegExp('^Tháng[ ]+0?'+month+'$','i');
  const folders=yearFolder.getFolders();let found=null;
  while(folders.hasNext()){
    const folder=folders.next();
    if(folder.isTrashed()||!rx.test(folder.getName()))continue;
    if(found||!directParent_(folder,expectedYearFolderId))throw new Error('MONTH_AMBIGUOUS');
    found=folder;
  }
  if(!found)throw new Error('MONTH_MISSING');
  return found;
}
function inspectOfficialArchiveV225() {
  assertOwner_();
  const root=DriveApp.getFolderById(OFFICIAL_ROOT);
  const ids=new Set();
  for(let month=1;month<=12;month++){
    const folder=resolveMonthV225_(root,'2027-'+String(month).padStart(2,'0')+'-01',OFFICIAL_ROOT);
    if(ids.has(folder.getId()))throw new Error('MONTH_AMBIGUOUS');
    ids.add(folder.getId());
  }
  console.log('OFFICIAL_2027_ROUTE_READ_ONLY='+ids.size+'/12; NO_WRITE');
}
function childFolderV225_(parent,name) {
  const it=parent.getFoldersByName(name);let folder;
  if(it.hasNext()){folder=it.next();if(it.hasNext())throw new Error('DUPLICATE_TEST_FOLDER');}
  else folder=parent.createFolder(name);
  if(folder.isTrashed()||!directParent_(folder,parent.getId()))throw new Error('TEST_PARENT_MISMATCH');
  return folder;
}
// Re-use the two VERIFIED V2.24 watermarked drafts, never completed inspections.
function testArchiveRoutingV225() {
  assertOwner_();const lock=LockService.getScriptLock();if(!lock.tryLock(1000))throw new Error('TEST_BUSY');
  try{
    const base=testFolder_();
    const sandbox=childFolderV225_(base,'ROUTING_TEST_V225');
    const year=childFolderV225_(sandbox,'2027');
    const january=childFolderV225_(year,'Tháng 01');
    const dest=resolveMonthV225_(year,'2027-01-01',year.getId());
    if(dest.getId()!==january.getId()||[OFFICIAL_ROOT,base.getId()].includes(dest.getId()))throw new Error('TEST_DEST_MISMATCH');
    const hashes={S:'f4717da4eb4157215da410b71c8ee0d5a53525f9cd26c4565438e301f7cbae0e',T:'09304ebf724102ec34d275ff1f41e8bacbf8418b101ea88b64d04836645e58a2'};
    for(const shift of ['S','T']){
      const srcName='TEST_DRAFT_2027-01-01_'+shift+'.pdf';
      const files=base.getFilesByName(srcName);
      if(!files.hasNext())throw new Error('TEST_SOURCE_MISSING');
      const src=files.next();
      if(files.hasNext()||src.isTrashed()||src.getMimeType()!=='application/pdf'||!directParent_(src,base.getId()))throw new Error('TEST_SOURCE_MISMATCH');
      const bytes=src.getBlob().getBytes();
      if(digest_(bytes)!==hashes[shift])throw new Error('TEST_SOURCE_HASH');
      const receipt=writeVerified_(dest,'TEST_ROUTING_2027-01-01_'+shift+'.pdf',bytes);
      console.log('ROUTE_TEST_VERIFIED '+shift+' '+receipt.id+' '+receipt.sha256);
    }
  }finally{lock.releaseLock();}
}
