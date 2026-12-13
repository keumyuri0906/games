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
  await page.evaluate(()=>{s.met=true;s.mode='manual';s.loc='본사';s.min=550;s.flags.meetDay=s.day;save();render()});
  await page.locator('[data-go="life"]').first().tap();
  const menu=page.getByRole('button',{name:'멤버 관계',exact:true});
  assert.equal(await menu.count(),1);
  await menu.tap();
  const cards=page.locator('.relationship-grid .relationship-member');
  assert.equal(await cards.count(),6);
  assert.ok(await cards.evaluateAll(elements=>elements.every((el,i)=>{
   const box=el.getBoundingClientRect(),other=elements[i%2?i-1:i+1].getBoundingClientRect();
   return box.top===other.top&&box.width>=100&&el.scrollWidth<=el.clientWidth+1&&box.left>=0&&box.right<=innerWidth;
  })));
  assert.match(await cards.first().innerText(),/신뢰 0/);
  assert.match(await cards.first().innerText(),/본사 · 만남 가능/);
  await page.locator('[data-act="romance-person"][data-id="sion"]').tap();
  const visit=page.locator('.sheet [data-act="visit-member"]');
  assert.equal(await visit.innerText(),'지금 만나기');await visit.tap();
  await page.locator('#sceneForm').waitFor();
  assert.deepEqual(await page.evaluate(()=>[app,view,selected,s.min]),['life','talk','sion',550]);
  await page.getByRole('button',{name:'개인 약속 · 관계'}).tap();
  assert.equal(await visit.count(),0);
  await page.locator('.sheet [data-close]').tap();
  await page.locator('#sceneInput').fill('안녕하세요');await page.locator('#sceneInput').press('Enter');
  await page.waitForFunction(()=>s.chats['scene-sion']?.some(m=>m.from==='me'&&m.text==='안녕하세요')&&!busy.has('sion'));
  async function selectAt(loc,min,events=[]){
   await page.evaluate(({loc,min,events})=>{s.loc=loc;s.min=min;s.events=events;go('life','romance')},{loc,min,events});
   await page.locator('[data-act="romance-person"][data-id="sion"]').tap();
  }
  await selectAt('카페',550);
  assert.match(await visit.innerText(),/본사.*20분/);await visit.tap();
  assert.deepEqual(await page.evaluate(()=>[view,selected,s.loc,s.min]),['talk','sion','본사',570]);
  await selectAt('카페',646,[{day:1,min:640,duration:40,t:'리허설',where:'공연장',team:true}]);
  assert.match(await cards.first().innerText(),/공연장 · 일정 중/);
  assert.match(await visit.innerText(),/11:20.*공연장/);await visit.tap();
  assert.deepEqual(await page.evaluate(()=>[view,selected,s.loc,s.min]),['talk','sion','공연장',680]);
  await selectAt('본사',1420);
  assert.match(await cards.first().innerText(),/숙소 · 휴식 중/);
  assert.equal(await visit.count(),0);assert.match(await page.locator('.sheet').innerText(),/숙소/);
  await page.locator('.sheet [data-close]').tap();
  await page.evaluate(()=>{s.rel.sion.stage=1;s.rel.sion.trust=30});
  await selectAt('연습실',710,[{plan:'sion',state:'booked',day:1,min:730,choice:'cafe',t:'시온 · 카페 약속',where:'개인 비밀 일정'}]);
  assert.match(await visit.innerText(),/카페.*20분/);await visit.tap();
  assert.deepEqual(await page.evaluate(()=>[view,selected,s.loc,s.events[0].state,s.romance.dates.at(-1).member]),['talk','sion','카페','만남 완료','sion']);
  assert.deepEqual(errors,[]);await page.close();console.log(width+'px local, travel, waiting and booked visits passed');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
