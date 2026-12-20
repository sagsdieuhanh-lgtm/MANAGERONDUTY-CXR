const {stats,normalize,leaveStats,parseLeave}=require('../cxr-roster.js'),assert=require('node:assert/strict');
const g={dates:['2026-06-27','2026-06-28','2026-06-29','2026-06-30','2026-07-01','2026-07-02','2026-07-03']};
const calc=(now,grant)=>stats(g,['A',['FC','NT','FC','S','F','C','F']],'2026','',grant,now);
assert.equal(calc('2026-06-30',[14,4]).times,1);
assert.equal(calc('2026-06-30',[14,4]).old,2);
const r=calc('2026-07-02',[14,4]);
assert.deepEqual([r.f,r.fc,r.left,r.times,r.expired,r.ratio],[1,2,12,2,2,100/14]);
assert.equal(calc('2026-07-02').ratio,null);
assert.equal(normalize('S / COOR'),'S/COOR');
assert.equal(normalize('FĐB'),'FĐB');
assert.equal(normalize('FC'),'FC');
assert.equal(normalize('F/HO JG'),'F/HO JG');
assert.equal(calc('2026-07-03',[14,4]).left,12);
assert.equal(calc('2026-07-03',[14,4]).times,3);
assert.equal(stats(g,['NV',['HỌP/C','ĐT/S','HO/C','GÃY','SC/GÃY','NT','FĐB']],'2026','',null,'2026-07-03').work,5);
const src={2026:{people:{A:{quota:14,months:[4,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0]}}}};
let x=leaveStats(g,['A',['FC','NT','FC','S','F','C','F']],'2026',[14,4],src,'2026-07-02');
assert.equal(x.f.remaining,8);assert.equal(x.f.used,1);assert.equal(x.f.planned,1);assert.equal(x.f.admin,5);assert.equal(x.f.discrepancy,true);assert.equal(x.fc.remaining,2);
x=leaveStats({dates:['2026-07-01','2027-01-01','2027-01-02']},['A',['F','FC','F']],'2027',undefined,src,'2027-01-02');
assert.equal(x.fc.quota,9);assert.equal(x.fc.remaining,8);assert.equal(x.f.quota,null);assert.equal(x.f.used,1);
const header=['STT','Mã nhân viên','Họ và Tên','','','','Tổng phép 2026 tối đa',...Array.from({length:12},(_,i)=>'T'+(i+1)),...Array.from({length:6},(_,i)=>'T'+(i+1)+'/27')];
const parsed=parseLeave([header,[1,123,'Nguyễn Trung Kiên','','','',16,...Array(18).fill(1)],[2,234,'Không Liên Quan','','','',12,...Array(18).fill(0)]],'2026',['KIENNT','HÙNG ADMIN']);
assert.deepEqual(Object.keys(parsed.entries),['KIENNT']);assert.deepEqual(parsed.missing,['HÙNG ADMIN']);assert.equal(parsed.entries.KIENNT.months.length,18);
assert.throws(()=>parseLeave([header,[1,123,'Nguyễn Trung Kiên','','','',16,'bad']],'2026',['KIENNT']),/Sai số phép/);
console.log('PASS F/FC separate balances, monthly overlap, carry and roster-only import');

{
 const {compareMonth,effective}=require('../cxr-roster.js');
 const a=[['BẢNG CÔNG THỰC TẾ THÁNG 07'],['','HỌ VÀ TÊN',...Array.from({length:31},(_,i)=>i+1)],[1,'An Bình','FC',...Array(30).fill('X8')]];
 const staff=[{name:'BINHA',map:{'2026-07-01':'F'}},{name:'HÙNG ADMIN'}];
 const {people,diff}=compareMonth(a,'2026-07',staff);
 assert.deepEqual(Object.keys(people),['BINHA']);assert.match(diff[0],/F → FC/);
 assert.throws(()=>compareMonth(a,'2026-08',staff));
 const p=effective({dates:['2026-07-01']},['BINHA',['F']],{'2026-07':people})('2026','2026-07',[14,2],'2026-12-01');
 assert.deepEqual([p.work,p.fc,p.left,p.old],[30,1,14,1]);
 a[2][2]='';assert.equal(compareMonth(a,'2026-07',staff).missing.length,1);
}
