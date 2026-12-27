'use strict';
const assert=require('node:assert/strict'),zlib=require('node:zlib');
function zip(files){
 const parts=[],central=[];let offset=0;
 for(const [name,xml] of Object.entries(files)){
  const n=Buffer.from(name),raw=Buffer.from(xml),data=zlib.deflateRawSync(raw),h=Buffer.alloc(30),c=Buffer.alloc(46);
  h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(8,8);h.writeUInt32LE(data.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(n.length,26);
  c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,6);c.writeUInt16LE(8,10);c.writeUInt32LE(data.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);
  parts.push(h,n,data);central.push(c,n);offset+=h.length+n.length+data.length;
 }
 const dir=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(Object.keys(files).length,8);end.writeUInt16LE(Object.keys(files).length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...parts,dir,end]);
}
const row=(r,body)=>'<row r="'+r+'">'+body+'</row>';
const cell=(r,v,t='inlineStr')=>'<c r="'+r+'" t="'+t+'">'+(t==='inlineStr'?'<is><t>'+v+'</t></is>':'<v>'+v+'</v>')+'</c>';
const sheet=(name,remove=false)=>'<worksheet><sheetData>'+row(1,cell('B1','0','s'))+row(2,cell('B2','46388','n'))+row(3,cell('A3',name)+cell('B3','S'))+row(4,cell('A4','TỔNG'))+row(5,cell('A5','HỌ VÀ TÊN'))+row(6,cell('B6','01/01/2027'))+row(7,cell('A7','NV&amp;TEST')+cell('B7','FC'))+row(8,remove?'':cell('A8','TỔNG'))+row(41,cell('A41','KHÔNG ĐỌC'))+'</sheetData></worksheet>';
const files=remove=>({'xl/workbook.xml':'<workbook><sheets><sheet name="Lịch Làm 2026" r:id="rId2"/><sheet name="Lịch Làm 2027" r:id="rId1"/></sheets></workbook>','xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="rId1" Type="x/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="x/worksheet" Target="worksheets/sheet2.xml"/></Relationships>','xl/sharedStrings.xml':'<sst><si><r><t>THỨ </t></r><r><t>6</t></r></si></sst>','xl/worksheets/sheet1.xml':sheet('2027',remove),'xl/worksheets/sheet2.xml':sheet('2026')});
(async()=>{const {readRosterWorkbook}=await import('../supabase/functions/cxr-roster-drive/roster-workbook.mjs');const r=await readRosterWorkbook(zip(files(false)));assert.equal(r.length,2);assert.equal(r[0].rows[2][0],'2026');assert.equal(r[1].rows[2][0],'2027');assert.equal(r[0].rows[0][1],'THỨ 6');assert.match(r[0].rows[1][1],/^\d{2}\/\d{2}\/2027$/);assert.equal(r[1].rows[6][0],'NV&TEST');assert.equal(r[1].rows[6][1],'FC');assert.equal(r[1].rows.length,40);await assert.rejects(()=>readRosterWorkbook(zip(files(true))),/thiếu dòng tổng/);await assert.rejects(()=>readRosterWorkbook(Buffer.from('invalid')));console.log('PASS native XLSX reader: compressed ZIP, reversed relationships, shared and numeric dates, FC, bounded rows, reject malformed');})().catch(e=>{console.error(e);process.exit(1)});
