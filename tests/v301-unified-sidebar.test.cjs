'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('v300-workspace.css','utf8');
const js=fs.readFileSync('v300-workspace.js','utf8');
const index=fs.readFileSync('index.html','utf8');
const readme=fs.readFileSync('README.md','utf8');
const unified=css.slice(css.indexOf('V3.01 · UNIFIED SIDE-BY-SIDE WORKSPACE'));
assert.ok(unified.length>1000,'V3.10 layout overrides must exist');
assert.match(unified,/#v300Root \.v300-sidebar\s*\{[\s\S]*?position:sticky/,'Sidebar stays fixed during content scroll');
const tablet=unified.match(/@media\(max-width:850px\)\{([\s\S]*?)\n\}\n@media\(max-width:540px\)/);
assert.ok(tablet,'V3.10 tablet/mobile responsive rules must exist');
assert.match(tablet[1],/#v300Root \.v300-shell\s*\{\s*display:grid;\s*grid-template-columns:100px minmax\(0,1fr\)/,
 'At <=850px rail and content must remain side by side');
assert.match(tablet[1],/#v300Root #v300Nav\s*\{\s*display:grid;/,
 'Mobile navigation must remain vertical, not horizontal carousel');
assert.match(tablet[1],/#v300Root \.v300-nav-folder\[open\]>div\s*\{\s*display:grid;/,
 'Expanded departments must be a vertical sidebar list');
assert.match(unified,/@media\(max-width:540px\)\{\s*#v300Root \.v300-shell\{grid-template-columns:82px minmax\(0,1fr\)/);
assert.match(unified,/@media\(max-width:360px\)\{\s*#v300Root \.v300-shell\{grid-template-columns:74px minmax\(0,1fr\)/);
assert.match(css,/#v300Root \.v300-main \.tablewrap,[\s\S]*?overflow-x:auto/,'Wide tables scroll inside content instead of moving page');

const release=index.match(/const APP_VERSION='(V\d+\.\d+)'/)?.[1];
assert.ok(release,'Internal build version must be present');
assert.ok(index.includes('const DISPLAY_VERSION=APP_VERSION;'),'Public version tracks running build');
const display=release;
assert.ok(index.includes('Báo cáo điều hành '+display),'Public title matches running version');
assert.match(index,/MANAGER ON DUTY/);
assert.ok(js.includes('id="v300Version">\'+(typeof APP_VERSION'),'Sidebar version matches app release');
assert.ok(index.indexOf('v300-workspace.css?v=')>index.indexOf('v225-role-access.css'),
  'Unified layout stylesheet must load after legacy style');
assert.ok(index.includes('v300-workspace.js?v='+release.slice(1)),
  'Workspace cache-bust must match current release');
assert.ok(js.includes('v300-cta')&&js.includes('XEM BÁO CÁO TGĐ'),
  'Existing report CTA must survive the layout change');
assert.ok(readme.includes(release)&&readme.includes('bên trái'),
  'README tracks latest release and sidebar workflow');
console.log('PASS V3.10: sidebar left and workspace right on PC, tablet and mobile; stacked phone navigation, exports/CTA retained');

assert.ok(js.includes('data-v300-command="mobile-menu"')&&css.includes('.v348-menu-open #v300Nav'));
assert.ok(css.includes('@media screen and (max-width:600px)'));
assert.ok(js.includes('function draftReset(){parkNative();'),'Date changes must not delete mounted legacy source panels');
assert.ok(js.includes('ticket!==serial||day!==date()'));
const managerMount=index.indexOf('window.SagsWorkspaceV300?.mount()!==true');
assert.ok(index.includes('managerRestoreDate();')&&managerMount>=0&&managerMount<index.indexOf("E('app').classList.remove('hidden')",managerMount));
const rnsOnly=index.slice(index.indexOf("unit='RNS_ONLY'"),index.indexOf('}unit=member.unit;'));
assert.ok(rnsOnly.includes('mountRnsOnly()')&&rnsOnly.includes('return;')&&!rnsOnly.includes('SagsWorkspaceV300?.mount()'));
assert.ok(js.includes("if(role()==='RNS_ONLY')return !!user()&&k==='read-sign'"));
assert.ok(js.includes('stateDay!==date()'));

assert.ok(index.includes('id="managerCompat" hidden inert aria-hidden="true"'));assert.ok(!index.includes('id="v220Hub"')&&!index.includes('src="./v220-friendly-ui.js'));assert.ok(index.lastIndexOf('function startManager()')>index.lastIndexOf('src="./v300-workspace.js'));assert.ok(!index.includes("document.querySelectorAll('[id^=\"tab-\"]').forEach"));assert.ok(js.includes("$('managerCompat')?.querySelector"));

assert.ok(js.includes("const MAIN_NAV=['report','analysis','viber-report','quick-shift-report','night-report','shuttle','ereport','radio-custody','work-roster','data-storage','read-sign','admin']"));
assert.ok(js.includes("return ['home-dashboard',...MAIN_NAV.filter(canOpen)].map(k=>button(main[k])).join"));
assert.ok(js.includes('function renderReportNav()')&&js.includes('2. Nhập liệu phòng')&&js.includes('getUnitPlan(k)?.status')&&js.includes('v409-unit-menu'));
assert.ok(js.includes('BTGD_ROUTES.includes(view)')&&css.includes('.v370-report-nav[hidden]'));
console.log('PASS V3.70: five main routes, role-gated BTGĐ subnavigation, compact input styles');

assert.ok(js.includes("'data-storage','quick-shift-report','viber-report'].includes(k))return hasReport(k);"));
require('./v406-access.test.cjs');
