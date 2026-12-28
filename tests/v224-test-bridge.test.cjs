const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync('apps-script/alcohol/Code.gs','utf8');
new vm.Script(script);
const sql=fs.readFileSync('server/manager-alcohol-test-bridge-v224.sql','utf8');
const edge=fs.readFileSync('supabase/functions/manager-alcohol-test-bridge/index.ts','utf8');
assert.match(sql,/d\.is_test and d\.service_date=date '2027-01-01'/);
assert.match(sql,/x\.attempts<4/);assert.match(sql,/interval '5 minutes'/);
assert.match(sql,/revoke all on function public\.manager_alcohol_v224_claim_test\(\) from public,anon,authenticated/);
assert.match(edge,/jwtVerify/);assert.match(edge,/audience:AUD/);assert.match(edge,/email_verified!==true/);
assert.match(script,/getIdentityToken\(\)/);assert.doesNotMatch(script,/getOAuthToken\(\)|SERVICE_ROLE_KEY/);
assert.match(script,/digest_\(fresh\.getBlob\(\)\.getBytes\(\)\)!==hash/);
console.log('V2.24 TEST bridge static invariants passed');

const admin=fs.readFileSync('server/manager-alcohol-admin-test-v224.sql','utf8');const ui=fs.readFileSync('v300-workspace.js','utf8');
assert.match(admin,/auth.uid\(\) is null/);assert.match(admin,/unit='ADMIN'/);assert.match(admin,/'official_enabled',false/);assert.match(ui,/manager_alcohol_v224_test_status/);assert.match(ui,/Không phải báo cáo chính thức/);assert.match(ui,/data\?\.official_enabled!==false/);
