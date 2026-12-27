// Only prepare a watermarked draft; never write any inspection field or signature.
import { CODES } from './plan.mjs';
const HASH=Object.freeze({S:'15099fa73dd57b5baceb1ffcb360e461c6ea29d5599a3f923d4372c45b912d3a',T:'c1d23c5655212c326f70eab847c426bd75525690f171c0fc1028358bc081b835'});
export async function renderDraft(template,{date,shift,code},lib){
 if(!['S','T'].includes(shift)||!CODES.includes(code)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('INVALID_DRAFT_PLAN');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',template)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==HASH[shift])throw Error('TEMPLATE_MISMATCH');
 const doc=await lib.PDFDocument.load(template,{updateMetadata:false});
 if(doc.getPageCount()!==2)throw Error('TEMPLATE_PAGES');
 const font=await doc.embedFont(lib.StandardFonts.HelveticaBold);
 for(const page of doc.getPages()){
  if(page.getWidth()<594||page.getWidth()>596||page.getHeight()<841||page.getHeight()>843)throw Error('TEMPLATE_SIZE');
  page.drawText('PLAN '+date+' | SHIFT '+shift+' | CANDIDATE '+code+' | DRAFT ONLY',{x:56,y:page.getHeight()-53,size:8,font,color:lib.rgb(.65,.05,.05)});
 }
 doc.setTitle('DRAFT ONLY - '+date+' '+shift);doc.setSubject('Planned candidate; no inspection or signature');
 return await doc.save({useObjectStreams:false});
}
