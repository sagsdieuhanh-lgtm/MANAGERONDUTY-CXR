'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const sources={'app/modules/radio-custody.v1.js':'4666e04c79819bf67813de0a5151daf1825af648','app/modules/radio-photo-vault.v1.js':'f63624c89ec88e1f1e24fc86534447d14173d4d1','app/vendor/exifr-lite-7.1.3.js':'840a9be09a52e764d9a48edee71015597ecac1d2','app/styles/radio-custody.v1.css':'2b0e87107ea48e8f11a8543f8c462a9a15dfe0a0','firebase-config.js':'5e9d3942ae7fe1fad8bb53c53c906352414bd887'};
for(const [p,h] of Object.entries(sources)){const b=fs.readFileSync('radio/'+p);assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p+' upstream integrity')}
const shell=read('radio/index.html'),js=read('radio/sign-only.js'),nav=read('v300-workspace.js');
assert.match(shell,/firebase-auth-compat\.js/);assert.doesNotMatch(shell,/v371-ereport|supabase\.js|v300-workspace/);
assert.match(nav,/if\(k==='radio-custody'\)\{root\.open\(new URL\('\.\/radio\/index\.html',document\.baseURI\)\.href,'_blank','noopener,noreferrer'\);return\}/);
async function scenario(data,{cache=false,exists=true,uid='test-radio-uid'}={}){
 const nodes={};for(const id of ['radioLogin','radioEntryActions','radioEntryStatus','radioAccount','radioPassword','radioOpen','radioLogout'])nodes[id]={hidden:true,dataset:{},value:'',textContent:'',querySelector:()=>({disabled:false})};
 let onAuth,opens=0,signouts=0;
 const user={uid,email:'test@ereport-sags.local',getIdToken:async()=>''};
 const auth={currentUser:user,onAuthStateChanged:f=>{onAuth=f},signOut:async()=>{signouts++},setPersistence:async()=>{},signInWithEmailAndPassword:async()=>{}};
 const firebase={apps:[],initializeApp(){},auth:()=>auth,firestore:()=>({collection:n=>{assert.equal(n,'users');return {doc:id=>{assert.equal(id,uid);return {get:async opts=>{assert.equal(opts.source,'server');return {exists,metadata:{fromCache:cache},data:()=>data}}}}}}})};
 const win={firebase,SAGS_FIREBASE_CONFIG:{},SAGSRadioCustodyV1:{open:()=>{opens++}},addEventListener(){}};
 vm.runInNewContext(js,{window:win,firebase,document:{getElementById:id=>nodes[id]},location:{reload(){throw Error('unexpected reload')}},Set,Promise,String});
 await onAuth(user);
 return {opens,signouts,session:win.__sagsGetSession(),status:nodes.radioEntryStatus.textContent};
}
(async()=>{let r=await scenario({active:true,role:'DH',name:'Fixture'});assert.equal(r.opens,1);assert.equal(r.session.profile.uid,'test-radio-uid');for(const [d,o] of [[{active:false,role:'DH'},{}],[{active:true,role:'UNKNOWN'},{}],[{active:true,role:'DH'},{cache:true}],[{active:true,role:'DH',mustChangePassword:true},{}],[{active:true,role:'DH'},{exists:false}]]){r=await scenario(d,o);assert.equal(r.opens,0);assert.equal(r.signouts,1)}console.log('PASS isolated radio: exact upstream assets, separate route, server-verified Firebase profile, denied/cached/missing/disabled/password-change blocked')})().catch(e=>{console.error(e);process.exitCode=1});
