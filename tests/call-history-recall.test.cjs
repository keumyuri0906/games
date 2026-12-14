const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict'), {test}=require('node:test');
for(const file of ['WISH.html','WISH2.html']){
 const h=fs.readFileSync(file,'utf8');
 const js=h.slice(h.indexOf('function wishCallHistoryFor('),h.indexOf('function groundedCallSafeReply('));
 function setup(calls){
  const s={day:4,calls};
  const ctx={s,memberIds:new Set(['riku','ryo']),everydayCallNow:()=>4*1440+720,relationshipOwnUtterance:x=>x,groundedPhoneRegister:(_a,_b,x)=>x,everydayCallChannels:['kakao'],activeCall:null};
  vm.createContext(ctx);vm.runInContext(js,ctx);
  return {lookup:()=>ctx.wishCallHistoryFor('riku'),ask:q=>ctx.wishCallHistoryAnswer('riku','kakao',q)};
 }
 const row=(kind,day,t='10:30',id='riku',extra={})=>({id,kind,day,t,...extra});
 const recent=(n,kind='incoming',id='riku')=>Array.from({length:n},(_,i)=>row(kind,4,'09:'+String(i).padStart(2,'0'),id));
 for(const n of [7,8,9])test(file+' yesterday after '+n+' newer calls',()=>{
  const a=setup([row('incoming',3),...recent(n)]);
  assert.match(a.ask('어제 통화했어?'),/어제 통화했어요/);
  assert.equal(a.lookup().length,Math.min(8,n+1));
 });
 test(file+' other members and future rows do not match',()=>{
  const a=setup([row('incoming',3),...recent(10,'incoming','ryo'),row('incoming',4,'14:00'),row('incoming',5)]);
  assert.match(a.ask('어제 통화했어?'),/어제 통화했어요/);
  assert.match(a.ask('오늘 통화했어?'),/기록은 없어요/);
  assert.equal(a.lookup().length,1);
 });
 test(file+' answered and missed today are distinct after more than eight calls',()=>{
  const a=setup([row('incoming',4,'08:00'),...recent(10,'missed')]);
  assert.match(a.ask('오늘 통화했어?'),/오늘 통화했어요/);
  assert.match(a.ask('오늘 부재중전화 왔어?'),/통화는 안 됐어요/);
  assert.match(setup(recent(10,'missed')).ask('오늘 통화했어?'),/기록은 없어요/);
 });
 test(file+' neutral recall matches connected calls in both directions',()=>{
  const a=setup([row('outgoing',3,'08:00','riku',{dialogue:[{}]}),...recent(10),row('missed',3,'09:00')]);
  assert.match(a.ask('어제 내가 전화했어?'),/어제 통화했어요/);
  assert.match(a.ask('어제 통화했어?'),/어제 통화했어요/);
  assert.match(a.ask('어제 네가 전화했어?'),/통화는 안 됐어요/);
 });
}
