// Server-only evidence contract. No browser claims, signatures or numeric defaults.
// resolve() must read an authenticated, access-restricted authoritative store;
// the adapter is intentionally not configured until the unit approves its source.
import {candidateFor} from '../supabase/functions/manager-alcohol-readiness/plan.mjs';
const hash=/^[a-f0-9]{64}$/;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,150}$/.test(v);
const time=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const fail=code=>Object.assign(new Error(code),{code});
export async function requireEvidence({record,evidence,now=Date.now()}){
 if(!evidence||typeof evidence.resolve!=='function'||typeof evidence.audit!=='function')
  throw fail('EVIDENCE_SOURCE_UNCONFIGURED');
 const key={date:record.date,shift:record.shift,approvalId:record.approvalId};
 let state='EVIDENCE_UNAVAILABLE';
 try{
  const e=await evidence.resolve(key);
  const m=e?.measurement,a=e?.authorization,p=e?.approval;
  state='MEASUREMENT_REQUIRED';
  if(!m||m.state!=='VERIFIED'||m.isTest!==false||m.date!==key.date||m.shift!==key.shift||
   !id(m.id)||!id(m.verifiedBy)||!hash.test(m.sourceSha256||'')||!time(m.verifiedAt)||Date.parse(m.verifiedAt)>now)
   throw fail(state);
  state='SIGNER_MISMATCH';
  const selected=candidateFor(e.roster,key.date,key.shift);
  if(selected.state!=='CANDIDATE'||selected.code!==record.candidateCode||record.signerCode!==selected.code)throw fail(state);
  state='AUTHORIZATION_REQUIRED';
  if(!a||a.state!=='ACTIVE'||a.isTest!==false||a.revokedAt!==null||a.signerCode!==selected.code||
   a.scope!=='ALCOHOL_ARCHIVE'||!id(a.id)||!id(a.grantedBy)||a.grantedBy!==a.signerCode||
   !hash.test(a.signatureSourceSha256||'')||!time(a.validFrom)||!time(a.validUntil)||
   Date.parse(a.validFrom)>now||Date.parse(a.validUntil)<=now)throw fail(state);
  state='RECORD_APPROVAL_REQUIRED';
  // Approval binds authentic source measurement, authorized signer, shift and the final PDF digest.
  // No authorization to reuse an image is itself an approval of a specific inspection.
  if(!p||p.state!=='APPROVED'||p.isTest!==false||p.revokedAt!==null||p.id!==key.approvalId||
   p.date!==key.date||p.shift!==key.shift||p.signerCode!==selected.code||p.approvedBy!==selected.code||
   p.measurementId!==m.id||p.measurementSha256!==m.sourceSha256||p.authorizationId!==a.id||
   p.signatureSourceSha256!==a.signatureSourceSha256||p.pdfSha256!==record.pdfSha256||
   !hash.test(p.pdfSha256||'')||!time(p.approvedAt)||Date.parse(p.approvedAt)<Date.parse(m.verifiedAt)||
   Date.parse(p.approvedAt)<Date.parse(a.validFrom)||Date.parse(p.approvedAt)>now)throw fail(state);
  state='EVIDENCE_VERIFIED';
 }catch(err){
  await evidence.audit({...key,state});
  throw fail(state);
 }
 // Audit failure also blocks all Drive operations. No private source/image/measurement in log.
 await evidence.audit({...key,state});
}
