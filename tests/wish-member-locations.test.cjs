const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const live=process.env.WISH_LIVE;
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const width of [320,393]){
  const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width,height:width===320?568:852},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=route.request().url();
   if(!live && url.startsWith('http://127.0.0.1:3287/')){
    const asset=path.join(root,new URL(url).pathname);
    if(require('node:fs').existsSync(asset))return route.fulfill({path:asset});
   }
   if(live&&route.request().method()==='GET'&&url.startsWith('https://keumyuri0906.github.io/'))return route.continue();
   return route.abort();
  });
  await page.goto(live||'http://127.0.0.1:3287/WISH.html');
  await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
  await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
  await page.locator('[data-go="map"]').first().tap();
  const open=page.getByRole('button',{name:'멤버 위치',exact:true});
  await open.tap();
  const rows=page.locator('.member-map-list li');
  assert.equal(await rows.count(),6);assert.equal(await rows.filter({hasText:'첫 만남 전'}).count(),6);
  await page.evaluate(()=>{s.met=true;s.day=2;s.min=700;s.loc='본사';s.events=[{day:2,min:690,duration:15,t:'개별 촬영',where:'촬영장',member:'riku'}];s.mode='manual';render()});
  const riku=rows.filter({hasText:'리쿠'});
  assert.match(await riku.innerText(),/촬영장/);assert.match(await riku.innerText(),/일정 중/);
  assert.equal(await rows.filter({hasText:'촬영장'}).count(),1);
  await page.evaluate(()=>advance(6));assert.match(await riku.innerText(),/현장 대기/);assert.match(await riku.innerText(),/대화 가능/);
  await page.locator('[data-back]').first().tap();await open.waitFor();assert.ok(await page.locator('[data-act="move"]').count()>=12);await open.tap();
  assert.ok(await rows.first().isVisible());
  assert.ok(await rows.evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth+1)));
  await page.evaluate(()=>{s.min=1430;render()});assert.equal(await rows.filter({hasText:'숙소에서 휴식'}).count(),6);
  const samples=await page.evaluate(()=>{
   const place=(minute,id='riku')=>{s.min=minute;const info=meetingPlace(id);return info.to?info.label:info.place};
   s.day=1;s.met=false;s.events=dayOneSchedule.map(e=>({...e}));s.loc='본사';
   const dayOne=[510,520,540,630,650,820,840,1080,1100,1439].map(m=>place(m));
   s.min=540;const beforeMeeting=canTalkHere('riku');s.met=true;const afterMeeting=canTalkHere('riku');
   s.day=2;s.events=[{day:2,min:1170,plan:'riku',choice:'walk',state:'booked'}];
   // A booked visit needs a qualifying relationship and a real arrival before the return trip.
   s.rel.riku.stage=1;
   const date=[1120,1150,1170].map(m=>place(m));
   s.events[0].state='취소';const cancelled=place(1170);
   s.events[0].state='booked';s.loc='공원';
   attendDate('riku',dateChoices.find(d=>d.id==='walk'),s.events[0]);
   date.push(place(1210),place(1230));
   s.events=[{day:2,min:1420,member:'riku',where:'촬영장',t:'야간 촬영',duration:30}];
   s.day=3;const overnight=[0,10,29,30].map(m=>place(m));
   let missing=0;
   for(let min=0;min<1440;min++)for(const member of M)if(!place(min,member.id))missing++;
   return {dayOne,date,cancelled,beforeMeeting,afterMeeting,overnight,missing};
  });
  assert.deepEqual(samples.dayOne,['숙소','숙소 → 본사','본사','본사 → 연습실','연습실','연습실 → 촬영장','촬영장','촬영장 → 숙소','숙소','숙소']);
  assert.deepEqual(samples.date,['숙소','숙소 → 공원','공원','공원 → 숙소','숙소']);
  assert.equal(samples.cancelled,'숙소');assert.equal(samples.beforeMeeting,false);assert.equal(samples.afterMeeting,true);
  assert.deepEqual(samples.overnight,['촬영장','촬영장 → 숙소','촬영장 → 숙소','숙소']);assert.equal(samples.missing,0);
  assert.deepEqual(errors,[]);await page.close();console.log(width+'px map roster, navigation, time transitions, layout OK');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
