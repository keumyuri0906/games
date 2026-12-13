const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const origin = process.env.WISH_TEST_URL || 'http://127.0.0.1:18762';
(async () => {
 const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
 try {
  for (const file of process.argv.slice(2).length ? process.argv.slice(2) : ['WISH.html','WISH2.html']) {
   const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const errors=[]; page.on('pageerror',e=>errors.push(e.message));
   if (!process.env.WISH_TEST_URL) await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!==origin) return r.abort();
    const p=path.join(__dirname,'..',u.pathname);
    return fs.existsSync(p)&&fs.statSync(p).isFile()?r.fulfill({path:p}):r.abort();
   });
   await page.goto(origin+'/'+file+'#home',{waitUntil:'domcontentloaded'});
   await page.locator('#playerNameInput').fill('하윤'); await page.locator('#playerNameInput').press('Enter');
   await page.locator('[data-ios=unlock]').tap(); for(let i=0;i<4;i++) await page.locator('[data-ios=pin-digit][data-digit="0"]').tap();
   const result=await page.evaluate(()=>{
    go('home'); s.met=true; s.day=4; s.min=720; s.events=[]; s.calls=[]; s.notifs=[]; s.chats={}; s.sms=[];
    s.flags.privateOutreachDay=s.day; // legacy shared cap must not apply
    s.everydayCalls=undefined; privateLocationFact=()=>({kind:'available',available:true});
    Math.random=()=>0;
    for(const m of M){const r=s.rel[m.id];r.stage=3;r.trust=15;r.storyArc=null;r.offer=null;r.privateOutreach=undefined;}
    s.min=600;
    addChat('riku','me','우리 말 놓을까?',undefined,'kakao');
    addChat('riku','riku','좋아, 우리 말 놓자.',undefined,'kakao');
    addChat('sion','me','다른 사람한테도 반말해?',undefined,'kakao');
    addChat('sion','sion','형한테는 반말해.',undefined,'kakao');
    s.min=720;
    privateOutreachTick();
    const dms=['sion','riku','yushi','ryo','sakuya'].map(id=>[id,...['instagram','x'].flatMap(c=>chatMessages(id,c).filter(m=>m.privateOpening).map(m=>m.text))]);
    const sms=srcSmsThread('jaehee').filter(m=>!m.out).map(m=>m.text);
    const firstCounts=M.map(m=>s.rel[m.id].privateOutreach?.at);
    privateOutreachTick();
    const repeated=M.map(m=>s.rel[m.id].privateOutreach?.counts);
    const allMemory=M.map(m=>s.rel[m.id].memory.at(-1));
    const prompts=['riku','sion'].map(id=>characterRules(id,'call',false));
    const correction=['riku','jaehee'].map(id=>wishVoiceRetry('여러 가지 측면에서 충분히 이해할 수 있어요.',id));
    const fan=rikuCadence('bubble');
    s.min=180; const before=JSON.stringify(M.map(m=>s.rel[m.id].privateOutreach));
    privateOutreachTick(); const slept=before===JSON.stringify(M.map(m=>s.rel[m.id].privateOutreach));
    s.min=725; for(const m of M){s.rel[m.id].stage=0;s.rel[m.id].trust=0;}
    s.events=[{day:s.day,min:750,duration:45,t:'리쿠 녹음',member:'riku',where:'연습실'}];
    const dbg={ready:everydayCallReady(),visible:!document.hidden,active:document.activeElement?.outerHTML.slice(0,180),busy:[...busy],slot:everydayCallSlot('riku',everydayCallNow(),{spontaneous:true}),own:isMemberSchedule(s.events[0],'riku'),outside:everydayCallOutsideBusy()};
    everydayCallsTick(true);
    dbg.work=everydayCallState().work;
    const first=activeCall&&{id:activeCall.id,opening:activeCall.everydayOpening};
    if(activeCall)endCall();
    s.min=760; s.events.push({day:s.day,min:790,duration:45,t:'유우시 촬영',member:'yushi',where:'연습실'});
    everydayCallsTick(true);
    const second=activeCall&&{id:activeCall.id,opening:activeCall.everydayOpening};
    return {dbg,dms,sms,firstCounts,repeated,allMemory,prompts,correction,fan,slept,first,second,ring:!!document.getElementById('gameIncomingCall')};
   });
   assert.ok(result.dms.every(x=>x.length===2),file+': each eligible member can start a daytime DM');
   assert.equal(result.sms.length,1,file+': daytime text arrives');
   assert.ok(result.firstCounts.every(Number.isFinite));
   assert.ok(result.repeated.every(x=>Object.values(x).reduce((a,b)=>a+b,0)===1),'No duplicate burst on the same tick');
   assert.ok(result.allMemory.every(t=>t?.includes('먼저 보냄:')));
   assert.doesNotMatch(JSON.stringify([result.dms,result.sms,result.allMemory]),/유리|잘 자|자요\?/u);
   assert.match(result.prompts[0],/서로 반말을 쓰기로 합의/);
   assert.doesNotMatch(result.prompts[1],/서로 반말을 쓰기로 합의/);
   assert.ok(result.correction.every(Boolean),'Riku and Jaehee get an unnatural-reply retry');
   assert.doesNotMatch(result.fan,/선배/);
   assert.ok(result.slept,'No routine nudges during sleep');
   assert.equal(result.first?.id,'riku',JSON.stringify(result.dbg)); assert.match(result.first.opening,/녹음/);
   assert.equal(result.second?.id,'yushi'); assert.match(result.second.opening,/촬영/);
   assert.ok(result.ring,'The real incoming-call screen renders');
   await page.locator('#gameIncomingCall [data-act="acceptcall"]').tap();
   assert.ok(await page.evaluate(()=>activeCall?.connected&&activeCall.id==='yushi'),'The call can be answered');
   await page.evaluate(()=>endCall());
   assert.equal(await page.evaluate(()=>s.calls[0].kind),'incoming','The answered call is recorded');
   assert.deepEqual(errors,[]);
   console.log(file+': daytime DM/SMS, anti-spam, isolated register, dialogue checks, two separate work calls PASS');
   await page.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
