// Future archive worker core. Only a trusted, server-side approved record may call this.
// V2.23 does not wire this to cron while source/signature/writer authorization is absent.
import { CODES,monthFolder } from '../supabase/functions/manager-alcohol-readiness/plan.mjs';
import { requireEvidence } from './manager-alcohol-evidence-v225.mjs';
const ID=/^[A-Za-z0-9_-]{10,150}$/;
const HASH=/^[a-f0-9]{64}$/;
const ROOT_2027='1rhs7pALpsE94DrFuGQgS9pn1fK1oEA_B';
const error=code=>Object.assign(new Error(code),{code});
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
export async function sha256(bytes){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))}
export function archiveName(date,shift){return date.split('-').reverse().join('-')+'_'+(shift==='S'?'SANG':'TOI')+'.pdf'}
export async function archiveApproved({officialEnabled,record,bytes,drive,ledger,evidence}){
 // These fields MUST be sourced from a restricted server approval flow, never caller attestations.
 if(officialEnabled!==true||record?.measurementVerified!==true||record?.signatureAuthorized!==true||
  record?.signerCode!==record?.candidateCode||!CODES.includes(record?.candidateCode)||!['S','T'].includes(record?.shift)||
  !HASH.test(record?.pdfSha256||'')||!record?.approvalId)throw error('BLOCKED_APPROVAL');
 if(!(bytes instanceof Uint8Array)||bytes.length<100||bytes.length>10*1024*1024||new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-'||
   !new TextDecoder().decode(bytes.slice(-1024)).includes('%%EOF')||await sha256(bytes)!==record.pdfSha256)throw error('PDF_MISMATCH');
 await requireEvidence({record,evidence});
 if(!/^2027-\d{2}-\d{2}$/.test(record.date))throw error('YEAR_NOT_CONFIGURED');
 const root=await drive.get(ROOT_2027);
 if(root?.id!==ROOT_2027)throw error('ROOT_MISMATCH');
 const folder=monthFolder(record.date,root,await drive.children(ROOT_2027));
 if(!folder||!ID.test(folder.id)||folder.capabilities?.canAddChildren!==true)throw error('DRIVE_WRITE_PERMISSION');
 const name=archiveName(record.date,record.shift),key=record.date+':'+record.shift;
 // Atomically reserve a stable Drive ID before the first create. Reservation must reject changed input.
 // A database unique key (date,shift) plus an immutable digest+destination+ID survives a lost HTTP reply.
 const reservation=await ledger.reserve(key,{name,parent:folder.id,sha256:record.pdfSha256,approvalId:record.approvalId},()=>drive.generateId());
 if(!reservation||!ID.test(reservation.id)||reservation.name!==name||reservation.parent!==folder.id||
   reservation.sha256!==record.pdfSha256||reservation.approvalId!==record.approvalId)throw error('ARCHIVE_CONFLICT');
 const id=reservation.id, verify=f=>f?.id===id&&f.name===name&&f.mimeType==='application/pdf'&&f.trashed===false&&
    f.parents?.length===1&&f.parents[0]===folder.id&&Number(f.size)===bytes.length&&f.sha256Checksum===record.pdfSha256;
 // Exact-name duplicates block instead of replacing another report.
 const existing=await drive.findExact(folder.id,name);
 if(existing.some(f=>f.id!==id))throw error('DUPLICATE_NAME');
 let f=await drive.get(id); // adapter returns null ONLY on an explicit HTTP 404, never on generic failure
 if(f&&!verify(f))throw error('VERIFY_MISMATCH');
 if(!f){
  try{await drive.create({id,name,mimeType:'application/pdf',parents:[folder.id]},bytes)}
  catch(e){if(e?.status!==409)throw e} // same preallocated ID on retry; no new ID even after lost response
  f=await drive.get(id);
 }
 if(!verify(f))throw error('VERIFY_MISMATCH');
 await ledger.confirm(key,id,record.pdfSha256);
 return {state:'VERIFIED',id,name};
}

