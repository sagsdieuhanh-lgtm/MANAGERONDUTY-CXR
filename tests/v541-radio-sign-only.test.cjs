'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const html=read('radio/index.html'),js=read('radio/sign-only.js'),schema=read('radio/schema.sql'),activate=read('radio/activate.sql'),nav=read('v300-workspace.js');
assert.doesNotMatch(html+js,/firebase|SAGSRadioCustodyV1/i);
assert.ok(!fs.existsSync('radio/firebase-config.js'));
assert.match(html,/\.\.\/vendor\/supabase\.js/);
assert.match(js,/client\.auth\.getUser\(\)/);
assert.match(js,/from\('ops_members'\)/);
assert.match(js,/'manager_radio_sign',request\)/);
assert.match(js,/client\.rpc\('manager_radio_activate'/);
assert.match(js,/p_request:crypto\.randomUUID\(\)/);
assert.match(js,/if\(!r\.data\?\.ok\)/);
assert.match(schema,/enable row level security/g);
assert.match(schema,/create unique index manager_radio_one_held/);
assert.match(schema,/pg_advisory_xact_lock/);
assert.match(schema,/order by code for update/);
assert.match(schema,/holder_id is distinct from u/);
assert.match(schema,/insert into public\.manager_radio_events/);
assert.match(schema,/revoke all on public\.manager_radio_config,public\.manager_radio_devices,public\.manager_radio_events/);
assert.match(schema,/values\(1,false\)/);
assert.match(activate,/active and unit='ADMIN'/);
assert.match(activate,/not enabled for update/);
assert.doesNotMatch(nav,/if\(k==='radio-custody'\)\{root\.open/);assert.match(nav,/managerRadioFrame/);assert.match(nav,/renderRadio\(\)/);
assert.match(nav,/if\(k==='radio-custody'\)return hasReport\('ereport'\)\|\|\(radioManageUserId===user\(\)\.id&&radioManagePermission\)/);
new Function(js);
console.log('PASS standalone Supabase radio, separate route, no Firebase, atomic server-side signing and activation gates');

const warehouse=read('radio/warehouse.sql');
assert.match(warehouse,/generate_series\(1,15\)/);
assert.match(warehouse,/'TBDH01',false union all select 'TBDH02',false/);
assert.match(warehouse,/create policy radio_devices_admin_inventory/);
assert.match(warehouse,/holder_id is not null then raise exception/);
assert.match(warehouse,/alter table public\.manager_radio_stock_events enable row level security/);
assert.match(js,/client\.rpc\('manager_radio_stock'/);
assert.match(html,/id="warehouse"/);
console.log('PASS fixed inventory and admin-only warehouse regression');

const management=read('radio/management.sql');
assert.match(management,/manager_radio_managers/);
assert.match(management,/create policy radio_events_manager_read/);
assert.match(management,/ops_internal\.radio_can_manage\(\)/);
assert.match(management,/Chỉ ADMIN được phân quyền/);
assert.match(management,/manager_radio_incidents enable row level security/);
assert.match(management,/holder_id is not null then raise exception/);
assert.doesNotMatch(js,/manager_radio_permission_set/);
assert.match(read('rns-admin.js'),/manager_radio_permission_set/);
assert.match(html,/id="radioAdminLink"/);
assert.match(js,/SagsWorkspaceV300\?\.go\('admin'\)/);
assert.match(js,/manager_radio_can_manage/);
assert.doesNotMatch(js,/manager_radio_incident_report|cxr_roster_api|manager_radio_roster_keys/);assert.match(js,/manager_radio_lost/);assert.match(js,/manager_radio_incident_resolve/);
assert.doesNotMatch(html,/incidentDialog|incidentSection/);
assert.match(js,/select\('photo,signature,new_photo'\)/);
assert.match(html,/id="management"/);
assert.match(html,/id="permissionSection"/);
console.log('PASS radio management and single delegated permission regression');

assert.match(html,/id="traceTab"/);assert.match(html,/id="reportPhotoPrint"/);assert.match(js,/reportComplete/);assert.match(js,/link\.download/);assert.match(js,/actor_name\.ilike.*returned_for_name\.ilike/);assert.match(js,/SagsRadioEmbedded/);assert.match(read('rns-admin.css'),/rnsAccountActions/);assert.match(read('rns-admin.js'),/rnsAccountTable/);console.log('PASS embedded radio, trace filters, proof download, complete report and responsive account cards');

assert.match(js,/async function ensureRadioClient/);assert.match(js,/window\.parent\.SagsWorkspaceV300\?\.radioClient/);assert.match(js,/supabase-auth-fallback\.js/);assert.match(nav,/radioClient=frame=>/);assert.match(nav,/f\?\.contentWindow===frame/);assert.match(js,/await ensureRadioClient\(\);await identity\(\)/);console.log('PASS radio shared authenticated client and retryable standalone local SDK')

assert.doesNotMatch(js,/native-\+key|inp\.type='file'|createImageBitmap\(f\)/);assert.match(js,/navigator\.mediaDevices\.getUserMedia/);assert.match(js,/video\.srcObject!==stream/);assert.match(js,/captureStamp\(now\)/);assert.match(js,/g\.fillText\(when/);assert.match(js,/timeZone:'Asia\/Ho_Chi_Minh'/);assert.match(js,/delete photos\.new/);console.log('PASS V5.59 live camera only, timestamp burned into evidence, swap image invalidation');

assert.doesNotMatch(html,/id="signature"|id="clear"/);assert.match(js,/p_signature:null/);assert.doesNotMatch(js,/!ink|clearInk\(/);assert.match(schema,/p_signature is not null and/);assert.match(read('radio/photo-only-v566.sql'),/ALTER COLUMN signature DROP NOT NULL/i);assert.match(js,/Chữ ký \(lịch sử\)/);console.log('PASS radio photo-only confirmation with legacy evidence retained');

const proxy=read('radio/return-on-behalf.sql');
assert.match(proxy,/not ops_internal.radio_can_manage\(\)/);
assert.match(proxy,/for update;/i);
assert.match(proxy,/device.held_at is distinct from p_held_at/);
assert.match(proxy,/Trả thay vì người nhận quên trả/);
assert.match(js,/manager_radio_return_on_behalf/);
assert.match(html,/id="traceToday"/);

const ledgerSQL=read('radio/ledger-v29.sql');
assert.match(ledgerSQL,/security_invoker=true/);
assert.match(ledgerSQL,/is distinct from d.held_at/);
assert.match(ledgerSQL,/lead\(received\)/);
assert.match(js,/manager_radio_pending_devices/);
assert.match(js,/Nhận tiếp/);
const helpers=new Function('addDay',js.slice(js.indexOf('function period29'),js.indexOf("for(const id of ['week29'"))+js.slice(js.indexOf('function classify29'),js.indexOf('async function loadLedger'))+';return {period29,classify29,summary29}')((d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10));
assert.deepEqual(helpers.period29('2027-01-01',false),['2026-12-28','2027-01-03']);
assert.deepEqual(helpers.period29('2028-02-03',true),['2028-02-01','2028-02-29']);
const due_at='2026-12-22T08:30:00+07:00';
assert.equal(helpers.classify29({state:'OPEN',due_at},Date.parse(due_at)),'Quá hạn chưa trả');
assert.equal(helpers.classify29({state:'MISSING',due_at},0),'Không ký trả');
assert.deepEqual(helpers.summary29(['PROXY','RETURNED','OPEN','MISSING'].map(state=>({actor_name:'A',actor_id:'1',state}))),[['A',4,1,1,1,1,0,0]]);
console.log('PASS radio ledger: period boundaries, missing signatures and proxy returns');

const receiveHelpers=new Function('$',js.slice(js.indexOf("const VN='Asia/Ho_Chi_Minh'"),js.indexOf('function overdue'))+';return {receiveSnapshot,sameReceiveDuty,receiveAllowed,receiveDutyDay}')(()=>({addEventListener(){}}));
const now=Date.parse('2026-12-23T01:00:00+07:00'),held_at='2026-12-22T18:15:00+07:00',prior={name:'Nhân viên A',shift:'PM',held_at};
const snap=receiveHelpers.receiveSnapshot({code:'DH01',held_at},prior);
assert.deepEqual(snap,{name:'Nhân viên A',shift:'PM',held_at});
assert.equal(receiveHelpers.sameReceiveDuty(snap,'PM',now),true);
assert.equal(receiveHelpers.sameReceiveDuty(snap,'AM',now),false);
assert.equal(receiveHelpers.sameReceiveDuty(snap,'PM',Date.parse('2026-12-23T18:30:00+07:00')),false);
assert.equal(receiveHelpers.receiveDutyDay('PM',now),'2026-12-22');
for(const b of [null,{...prior,name:''},{...prior,shift:null},{...prior,held_at:'2026-12-22T18:16:00+07:00'}])assert.equal(receiveHelpers.receiveSnapshot({code:'DH01',held_at},b),null);
assert.equal(receiveHelpers.receiveAllowed(snap,'PM',false),false);
assert.equal(receiveHelpers.receiveAllowed(snap,'',true),false);
assert.equal(receiveHelpers.receiveAllowed(snap,'PM',true),true);
assert.equal(receiveHelpers.receiveAllowed(null,'AM',false),true);
assert.match(js,/if\(!receiveAllowed\(choice\.receive/);
assert.match(js,/ownCodes=new Set\(held\.map/);
assert.match(html,/id="receiveWarning"/);assert.match(html,/id="receiveAck" type="checkbox"/);
assert.match(js,/Đã xác nhận nhận bàn giao trực tiếp/);
console.log('PASS V2.15 receiving guard, same overnight duty, independent shift, stale metadata and self-held exclusion');
