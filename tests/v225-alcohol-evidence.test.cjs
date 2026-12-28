'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {CODES}=await import('../supabase/functions/manager-alcohol-readiness/plan.mjs');
 const {requireEvidence}=await import('../server/manager-alcohol-evidence-v225.mjs');
 const {archiveApproved,sha256}=await import('../server/manager-alcohol-archive-v223.mjs');
 // In-memory metadata and non-document fixture only; no actual measurements, signatures or Drive writes.
 const date='2027-01-01',shift='T',code=CODES[1],now=Date.parse('2027-01-01T12:00:00Z'),at='2027-01-01T10:00:00Z';
 const bytes=new TextEncoder().encode('%PDF-1.7\n'+'TEST '.repeat(100)+'\n%%EOF'),pdfSha256=await sha256(bytes);
 const sourceSha256='a'.repeat(64),signatureSourceSha256='b'.repeat(64);
 const record={date,shift,candidateCode:code,signerCode:code,measurementVerified:true,signatureAuthorized:true,approvalId:'fixture-approval',pdfSha256};
 const fixture={
  roster:{groups:[{dates:[date],rows:CODES.map((c,i)=>[c,[i===1?'C':i===2?'T':'NT']])}]},
  measurement:{state:'VERIFIED',isTest:false,date,shift,id:'fixture-measurement',verifiedBy:'fixture-verifier',sourceSha256,verifiedAt:at},
  authorization:{state:'ACTIVE',isTest:false,revokedAt:null,id:'fixture-auth',signerCode:code,grantedBy:code,scope:'ALCOHOL_ARCHIVE',signatureSourceSha256,validFrom:at,validUntil:'2099-01-01T00:00:00Z'},
  approval:{state:'APPROVED',isTest:false,revokedAt:null,id:record.approvalId,date,shift,signerCode:code,approvedBy:code,measurementId:'fixture-measurement',measurementSha256:sourceSha256,authorizationId:'fixture-auth',signatureSourceSha256,pdfSha256,approvedAt:at}
 };
 const logs=[];
 const adapter=data=>({resolve:async key=>{assert.deepEqual(key,{date,shift,approvalId:record.approvalId});return data},audit:async item=>logs.push(item)});
 const check=(data)=>requireEvidence({record,evidence:adapter(data),now});
 await assert.rejects(()=>requireEvidence({record,now}),/EVIDENCE_SOURCE_UNCONFIGURED/);
 await check(fixture);
 assert.equal(logs.at(-1).state,'EVIDENCE_VERIFIED');
 for(const [field,update,error] of [
  ['measurement',null,'MEASUREMENT_REQUIRED'],
  ['measurement',{isTest:true},'MEASUREMENT_REQUIRED'],
  ['measurement',{shift:'S'},'MEASUREMENT_REQUIRED'],
  ['measurement',{verifiedAt:'2099-01-01T00:00:00Z'},'MEASUREMENT_REQUIRED'],
  ['authorization',{revokedAt:at},'AUTHORIZATION_REQUIRED'],
  ['authorization',{validUntil:at},'AUTHORIZATION_REQUIRED'],
  ['authorization',{grantedBy:CODES[0]},'AUTHORIZATION_REQUIRED'],
  ['authorization',{scope:'OTHER'},'AUTHORIZATION_REQUIRED'],
  ['authorization',{signerCode:CODES[0]},'AUTHORIZATION_REQUIRED'],
  ['approval',null,'RECORD_APPROVAL_REQUIRED'],
  ['approval',{isTest:true},'RECORD_APPROVAL_REQUIRED'],
  ['approval',{revokedAt:at},'RECORD_APPROVAL_REQUIRED'],
  ['approval',{measurementSha256:'c'.repeat(64)},'RECORD_APPROVAL_REQUIRED'],
  ['approval',{signatureSourceSha256:'c'.repeat(64)},'RECORD_APPROVAL_REQUIRED'],
  ['approval',{pdfSha256:'c'.repeat(64)},'RECORD_APPROVAL_REQUIRED'],
  ['approval',{date:'2027-01-02'},'RECORD_APPROVAL_REQUIRED'],
  ['approval',{approvedBy:CODES[0]},'RECORD_APPROVAL_REQUIRED'],
  ['roster',{groups:[]},'SIGNER_MISMATCH']
 ]){
  await assert.rejects(()=>check({...fixture,[field]:update===null?null:{...fixture[field],...update}}),new RegExp(error));
  assert.equal(logs.at(-1).state,error);
 }
 for(const l of logs)assert.deepEqual(Object.keys(l).sort(),['approvalId','date','shift','state']);
 let calls=0;const drive={get:async()=>{calls++;throw Error('UNEXPECTED_DRIVE')}};
 // Legacy approval booleans alone must never reach Drive.
 await assert.rejects(()=>archiveApproved({officialEnabled:true,record,bytes,drive}),/EVIDENCE_SOURCE_UNCONFIGURED/);
 await assert.rejects(()=>archiveApproved({officialEnabled:true,record,bytes,drive,evidence:adapter(null)}),/MEASUREMENT_REQUIRED/);
 await assert.rejects(()=>requireEvidence({record,now,evidence:{...adapter(fixture),audit:async()=>{throw Error('AUDIT_FAILURE')}}}),/AUDIT_FAILURE/);
 assert.equal(calls,0);
 console.log('PASS V2.25 fail-closed evidence, signer/shift/date binding, revocation, exact PDF digest and minimal audit');
})().catch(e=>{console.error(e);process.exitCode=1});
