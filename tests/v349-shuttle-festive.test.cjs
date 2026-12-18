'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
require('../v21-shuttle-model.js');require('../v24-shuttle-grid.js');require('../v21-shuttle-export.js');require('../v349-shuttle-festive.js');
const m=globalThis.SagsShuttleModel,g=globalThis.SagsShuttleGridV24._test,e=globalThis.SagsShuttleExport._test,f=globalThis.SagsShuttleFestiveV349._test;
for(const [day,n] of [['2026-12-04',4],['2026-12-05',4],['2026-12-06',1],['2026-12-07',4]]){
 const rows=m.qaItDefaults(day,[]);assert.equal(rows.length,7);
 assert.deepEqual(rows.map(x=>[x.direction,x.departure_min,x.quantity]),m.defaults.map(x=>[x.direction,x.departure_min,[420,990].includes(x.departure_min)?n:0]));
 assert.equal(g.assemble([],[],day).find(x=>x.departure_min===420).total,n);
 assert.equal(e.normalize([],[],day).find(x=>x.departure_min===990).total,n);
 assert.equal(e.normalize([],[],day).find(x=>x.departure_min===1050).total,0);
 assert.ok(g.makeGrid('NHA_CXR',g.assemble([],[],day),'QA').includes('v349-default'));
}
const saved={unit:'QA_IT',direction:'NHA_CXR',departure_min:420,line_no:0,quantity:0};
assert.equal(m.qaItDefaults('2026-12-06',[saved]).find(x=>x.departure_min===420).quantity,0);
assert.deepEqual(m.qaItDefaults('',[]),[]);
function decode(bytes){
 let acc=0,bits=0,prev=null,dict=[],out=[],next=258;
 const reset=()=>{dict=Array.from({length:256},(_,i)=>[i]);next=258;prev=null;};
 reset();
 for(const b of bytes){acc|=b<<bits;bits+=8;while(bits>=9){const code=acc&511;acc>>>=9;bits-=9;
  if(code===256){reset();continue;}if(code===257)return Uint8Array.from(out);
  const curr=dict[code]||(code===next&&prev?[...prev,prev[0]]:null);assert.ok(curr,'Invalid LZW code '+code);
  out.push(...curr);if(prev)dict[next++]=[...prev,curr[0]];prev=curr;
 }}throw Error('No GIF end code');
}
const pixels=Uint8Array.from({length:30000},(_,i)=>(i*37+(i>>5)*23)%256);
assert.deepEqual(decode(f.lzw(pixels)),pixels);
assert.ok(!fs.readFileSync('index.html','utf8').includes('data-v21-export="gif"'));
assert.ok(fs.readFileSync('index.html','utf8').includes('data-v21-export="png"'));
(async()=>{const gif=f.encoder(4,4);gif.frame(new Uint8Array(16),4,4);gif.frame(new Uint8Array(4).fill(3),4,1,0,0);const b=new Uint8Array(await gif.finish().arrayBuffer());assert.equal(Buffer.from(b.slice(0,6)).toString(),'GIF89a');assert.equal(b[b.length-1],59);console.log('PASS QA/IT daily rules, preserved overrides, legacy GIF encoder isolated; PNG is the only user image export');})().catch(e=>{console.error(e);process.exitCode=1;});

const extra=[{direction:'NHA_CXR',departure_min:600,line_no:0},{direction:'CXR_NHA',departure_min:990,line_no:1}];
const extraRows=m.qaItDefaults('2026-12-06',[],extra);assert.equal(extraRows.length,9);assert.equal(extraRows.find(x=>x.departure_min===600).quantity,0);assert.equal(extraRows.find(x=>x.line_no===1).quantity,0);assert.equal(e.normalize([],extra,'2026-12-06').find(x=>x.departure_min===600).units[3].quantity,0);assert.equal(g.assemble([],extra,'2026-12-06').find(x=>x.line_no===1).cells[3].quantity,0);
assert.equal(m.qaItDefaults('2026-12-06',[{unit:'QA_IT',direction:'NHA_CXR',departure_min:1050,line_no:0,quantity:2}]).find(x=>x.departure_min===1050).quantity,2);

assert.equal(f.tracks.length,4);assert.ok(f.tracks.every(x=>x.url.startsWith('https://')&&x.license));assert.equal(f.tracks[0].title,'Jingle Bells · Cheerful Band');const musicSource=fs.readFileSync('v349-shuttle-festive.js','utf8');assert.ok(!musicSource.includes('createOscillator'));assert.ok(musicSource.includes('v352NextTrack')&&musicSource.includes('audio.play()'));

assert.ok(musicSource.includes('audio.volume=1;'));assert.ok(musicSource.includes('if(!active){stop();track=0;'));

assert.ok(musicSource.includes('const delay=22')&&musicSource.includes('frames=40'));assert.ok(fs.statSync('assets/holiday/tree-card-v356.webp').size>3000);
