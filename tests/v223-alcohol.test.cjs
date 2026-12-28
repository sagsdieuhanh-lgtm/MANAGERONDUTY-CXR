'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const {CODES,candidateFor,monthFolder}=await import('../supabase/functions/manager-alcohol-readiness/plan.mjs');
 const {renderDraft}=await import('../supabase/functions/manager-alcohol-readiness/draft.mjs');
 const {archiveApproved,sha256,archiveName}=await import('../server/manager-alcohol-archive-v223.mjs');
 const dates=['2027-01-01'],date=dates[0],make=values=>({groups:[{dates,rows:CODES.map((c,i)=>[c,[values[i]]])}],warnings:[]});
 assert.equal(candidateFor(make(['NT','S','C','S','NT','F','']),date,'S').code,CODES[1]);
 assert.equal(candidateFor(make(['NT','S','C','T','NT','F','']),date,'T').code,CODES[2]);
 assert.equal(candidateFor(make(['','S','C','S','NT','F','']),date,'S').state,'ROSTER_INCOMPLETE');
 assert.equal(candidateFor(make(['NT','NT','NT','NT','NT','F','NT']),date,'S').state,'NO_ELIGIBLE');
 const bad=make(['S','S','S','S','S','S','S']);bad.warnings=[{group:0,date}];assert.equal(candidateFor(bad,date,'S').state,'ROSTER_WARNING');
 bad.warnings=[];bad.groups[0].rows[6][0]=CODES[0];assert.equal(candidateFor(bad,date,'S').state,'ROSTER_MAPPING_REQUIRED');
 const root={id:'1rhs7pALpsE94DrFuGQgS9pn1fK1oEA_B',name:'2027',mimeType:'application/vnd.google-apps.folder'};
 const folder={id:'folder123456789',name:'Tháng 01',mimeType:root.mimeType,parents:[root.id],capabilities:{canAddChildren:true}};
 assert.equal(monthFolder(date,root,[folder]).id,folder.id);assert.equal(monthFolder('2026-12-31',root,[folder]),null);
 assert.equal(monthFolder(date,root,[folder,folder]),null);assert.equal(monthFolder('2027-02-30',root,[folder]),null);
 const bytes=new TextEncoder().encode('%PDF-1.7\n'+'TEST '.repeat(100)+'\n%%EOF'),hash=await sha256(bytes);
 const record={date,shift:'S',candidateCode:CODES[0],signerCode:CODES[0],measurementVerified:true,signatureAuthorized:true,approvalId:'TEST-only',pdfSha256:hash};
 let id='generated123456789',allocated=null,file=null,creates=0,generated=0,confirms=0,duplicate=false,lose=false;
 const drive={get:async k=>k===root.id?root:file,children:async()=>[folder],generateId:async()=>{generated++;return id},findExact:async()=>duplicate?[{id:'different_file'}]:file?[file]:[],create:async(meta,b)=>{creates++;file={...meta,trash:false,trashed:false,size:String(b.length),sha256Checksum:hash};if(lose)throw Error('connection lost')}};
 const ledger={reserve:async(_key,data,generate)=>allocated||(allocated={...data,id:await generate()}),confirm:async()=>{confirms++}};
 const verifiedAt='2020-01-01T00:00:00Z',sourceSha256='a'.repeat(64),signatureSourceSha256='b'.repeat(64);
 // In-memory metadata only, no actual signature, measurement or real Drive operations.
 const evidence={audit:async()=>{},resolve:async()=>({
  roster:make(['S','NT','NT','NT','NT','NT','NT']),
  measurement:{state:'VERIFIED',isTest:false,date,shift:'S',id:'fixture-measurement',verifiedBy:'fixture-verifier',sourceSha256,verifiedAt},
  authorization:{state:'ACTIVE',isTest:false,revokedAt:null,id:'fixture-auth',signerCode:CODES[0],grantedBy:CODES[0],scope:'ALCOHOL_ARCHIVE',signatureSourceSha256,validFrom:verifiedAt,validUntil:'2099-01-01T00:00:00Z'},
  approval:{state:'APPROVED',isTest:false,revokedAt:null,id:record.approvalId,date,shift:'S',signerCode:CODES[0],approvedBy:CODES[0],measurementId:'fixture-measurement',measurementSha256:sourceSha256,authorizationId:'fixture-auth',signatureSourceSha256,pdfSha256:hash,approvedAt:verifiedAt}
 })};
 const req={officialEnabled:true,record,bytes,drive,ledger,evidence};
 await assert.rejects(()=>archiveApproved({...req,officialEnabled:false}),/BLOCKED_APPROVAL/);
 await assert.rejects(()=>archiveApproved({...req,record:{...record,signatureAuthorized:false}}),/BLOCKED_APPROVAL/);
 await assert.rejects(()=>archiveApproved({...req,record:{...record,signerCode:CODES[1]}}),/BLOCKED_APPROVAL/);
 await assert.rejects(()=>archiveApproved({...req,record:{...record,pdfSha256:'f'.repeat(64)}}),/PDF_MISMATCH/);
 assert.equal(creates,0);assert.equal(generated,0);
 lose=true;await assert.rejects(()=>archiveApproved(req),/connection lost/);assert.equal(creates,1);assert.equal(confirms,0);
 assert.equal((await archiveApproved(req)).state,'VERIFIED');assert.equal(creates,1);assert.equal(generated,1);assert.equal(confirms,1);
 duplicate=true;await assert.rejects(()=>archiveApproved(req),/DUPLICATE_NAME/);duplicate=false;
 file.sha256Checksum='b'.repeat(64);await assert.rejects(()=>archiveApproved(req),/VERIFY_MISMATCH/);
 assert.equal(archiveName(date,'S'),'01-01-2027_SANG.pdf');assert.equal(archiveName(date,'T'),'01-01-2027_TOI.pdf');
 const sql=fs.readFileSync('server/manager-alcohol-readiness-v223.sql','utf8');
 assert.match(sql,/primary key\(service_date,shift,slot,is_test\)/);assert.match(sql,/30,35,40,45 1,11/);assert.match(sql,/official_enabled',false/);
 assert.match(sql,/token_hash=null/);assert.match(sql,/where not is_test/);assert.match(sql,/grant execute on function public.manager_alcohol_v223_claim.*to service_role/);
 const edge=fs.readFileSync('supabase/functions/manager-alcohol-readiness/index.ts','utf8');assert.match(edge,/drive.readonly/);assert.doesNotMatch(edge,/\/upload\/drive|drive\.files\.create/);
 for(const shift of ['S','T']){const pdf=fs.readFileSync('forms/alcohol-draft/'+shift+'.pdf');assert.equal(pdf.subarray(0,5).toString(),'%PDF-');assert.ok(pdf.length>20000)}
 const template=fs.readFileSync('forms/alcohol-draft/S.pdf');let renders=0;const mockLib={PDFDocument:{load:async()=>({getPageCount:()=>2,embedFont:async()=>({}),getPages:()=>Array.from({length:2},()=>({getWidth:()=>595,getHeight:()=>842,drawText:(v)=>{assert.match(v,/PLAN 2027-01-01.*DRAFT ONLY/);renders++}})),setTitle:()=>{},setSubject:()=>{},save:async()=>template})},StandardFonts:{HelveticaBold:'HelveticaBold'},rgb:()=>({})};await renderDraft(template,{date,shift:'S',code:CODES[0]},mockLib);assert.equal(renders,2);await assert.rejects(()=>renderDraft(template,{date,shift:'T',code:CODES[0]},mockLib),/TEMPLATE_MISMATCH/);
 const draftSql=fs.readFileSync('server/manager-alcohol-drafts-v223.sql','utf8');assert.match(draftSql,/primary key\(service_date,shift,is_test\)/);assert.match(draftSql,/not d.is_test/);assert.match(draftSql,/interval '7 days'/);
 console.log('PASS V2.23 live roster selection, ambiguity, year/month safety, PDF approval/sha256, lost-upload idempotency, duplicates, locked scheduler and draft templates');
})().catch(e=>{console.error(e);process.exitCode=1});

