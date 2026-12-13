const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..');
const origin='http://127.0.0.1:3242';
const safari=process.argv.includes('--webkit');
async function run(browser,file,width){
 const page=await browser.newPage({viewport:{width,height:width===320?568:844},isMobile:true,hasTouch:true});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.setDefaultTimeout(10000);
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin===origin&&(url.pathname==='/'+file||/^\/assets\/[\w.-]+\.js$/.test(url.pathname)))
   return route.fulfill({path:path.join(root,url.pathname)});
  return route.abort();
 });
 const button=a=>page.locator('[data-act="'+a+'"]');
 const tap=async a=>button(a).first().tap();
 const unlock=async()=>{
  await page.locator('[data-ios="unlock"]').tap();
  for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 };
 try{
  await page.goto(origin+'/'+file);
  await page.locator('#playerNameInput').fill('루아');
  await page.locator('#playerNameInput').press('Enter');
  await unlock();
  await page.evaluate(()=>{s.mode='manual';s.settings.notifications=false;go('kakao','chat','staff')});
  await page.locator('#chatInput').fill('인수인계합시다');
  await page.locator('#chatInput').press('Enter');
  assert.match(await page.evaluate(()=>s.chats.staff.at(-1).text),/본사 3층/);
  await tap('staff-handoff');
  await tap('startwork');
  assert.deepEqual(await page.evaluate(()=>[s.loc,s.min,s.met]),['본사',540,false]);
  assert.match(await page.locator('#phone').innerText(),/10:30.*연습실/);
  assert.equal(await button('meet').count(),0);
  await page.locator('[data-back]').first().tap();
  await page.evaluate(()=>go('life'));
  await tap('startwork');
  await tap('ack-handoff');
  assert.deepEqual(await page.evaluate(()=>[s.min,s.flags.staffHandoff,s.met]),[540,{day:1,min:540},false]);
  await tap('meet');
  assert.deepEqual(await page.evaluate(()=>[s.met,s.min,s.tasks.find(t=>t.id===1).done]),[true,555,true]);
  // Simulate the existing save from the screenshot, after the old greeting flow.
  const previous=await page.evaluate(()=>{
   delete s.flags.staffHandoff;s.min=573;s.fatigue=11;
   s.events.push({day:1,min:610,t:'비공개 약속',where:'공원',scope:'personal'});
   go('kakao','chat','staff');return JSON.stringify([s.work,s.chats.group,s.rel,s.tasks,s.events]);
  });
  await tap('staff-handoff');
  assert.doesNotMatch(await page.locator('.sheet').innerText(),/비공개 약속/);
  assert.match(await page.locator('.sheet').innerText(),/업무 매뉴얼/);
  await tap('ack-handoff');
  assert.equal(await page.evaluate(()=>JSON.stringify([s.work,s.chats.group,s.rel,s.tasks,s.events])),previous);
  assert.deepEqual(await page.evaluate(()=>[s.min,s.flags.staffHandoff]),[573,{day:1,min:573}]);
  await page.evaluate(()=>go('life'));
  await tap('staff-handoff');
  assert.match(await page.locator('.sheet').innerText(),/09:33 확인 완료/);
  assert.equal(await button('ack-handoff').count(),0);
  await page.locator('.sheet [data-close]').tap();
  await tap('player-condition');
  assert.match(await page.locator('.sheet').innerText(),/11\/100/);
  await page.locator('.sheet [data-act="rest"]').tap();
  assert.deepEqual(await page.evaluate(()=>[s.min,s.fatigue,!!document.querySelector('.sheet')]),[633,0,false]);
  await page.evaluate(()=>go('company','schedule'));
  await page.locator('.sm-event').filter({hasText:'인수인계'}).tap();
  await page.locator('.sheet [data-act="staff-handoff"]').tap();
  assert.match(await page.locator('.sheet').innerText(),/09:33 확인 완료/);
  await page.locator('.sheet [data-close]').tap();
  await page.reload();
  await page.locator('[data-ios="unlock"],[data-go="files"]').first().waitFor();
  if(await page.locator('[data-ios="unlock"]').isVisible())await unlock();
  await page.evaluate(()=>go('files'));
  await tap('staff-handoff');
  assert.match(await page.locator('.sheet').innerText(),/09:33 확인 완료/);
  await page.locator('.sheet [data-close]').tap();
  await page.evaluate(()=>{s.min=1410;s.fatigue=90;go('life')});
  await tap('player-condition');
  assert.match(await page.locator('.sheet').innerText(),/45\/100/);
  await page.locator('.sheet [data-act="rest"]').tap();
  assert.deepEqual(await page.evaluate(()=>[s.day,s.min,s.fatigue]),[2,30,45]);
  await page.evaluate(()=>{delete s.flags.staffHandoff;go('kakao','chat','staff')});
  await page.locator('#chatInput').fill('인수인계 자료 주세요');
  await page.locator('#chatInput').press('Enter');
  await tap('staff-handoff');
  await tap('ack-handoff');
  assert.deepEqual(await page.evaluate(()=>s.flags.staffHandoff),{day:2,min:30});
  assert.deepEqual(errors,[]);
  console.log('PASS',file,width,'private chat, arrival, greeting, legacy save, rest, schedule and reload');
 }catch(e){console.error(file,width,await page.locator('#phone').innerText().catch(()=>''));throw e}
 finally{await page.close()}
}
(async()=>{
 const browser=await(safari?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}));
 try{for(const w of [390,320])for(const f of ['WISH.html','WISH2.html'])await run(browser,f,w)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
